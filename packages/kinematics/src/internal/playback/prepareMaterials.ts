import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { retainedPropsOf } from "../performance/retainedProps";
import type { IReplayInput } from "./IReplayInput";
import { boundariesFor } from "./boundariesFor";
import { integrateReplay } from "./integrateReplay";
import { resolveMaterial } from "./resolveMaterial";

type Binding = IAutoMovieResult<Reader, Finding, Reader | null>;

function bindMaterial(domain: IReplayInput["domain"], history: Soft.IHistory, wearer?: string) {
  const replay = Soft.bindReplay(domain, history);
  const draw = Soft.prepareSoftBodySurfaceGeometry(domain);
  const stepAt = Soft.prepareSoftBodyStepAt(domain);
  const dt = domain.solver.fixedStepDuration;
  function surface(seconds: number) {
    const step = stepAt(seconds);
    const positions = replay.positions(seconds);
    const next = history.frames[step + 1];
    if (wearer && next && seconds > step * dt) {
      const fraction = (seconds - step * dt) / dt;
      const oneMinus = 1 - fraction;
      for (let i = 0; i < positions.length; ++i)
        positions[i] = positions[i]! * oneMinus + next[i]! * fraction;
    }
    return draw({ step, positions });
  }
  return { replay, surface, wearer };
}

export function prepareMaterials(
  base: Reader,
  props: IPerformanceSnapshot["props"],
  performers: readonly string[],
  query?: (input: IReplayInput, path: (string | number)[]) => IAutoMovieResult<ReturnType<typeof integrateReplay>, Finding, null>,
  unavailable?: ReadonlySet<string>,
  source?: { model: Pick<IAutoMovieCompilerModel, "product">; selection: IPerformanceSnapshot["selection"] },
): Binding {
  const errors: Finding[] = [];
  const materials = new Map<string, ReturnType<typeof bindMaterial>>();
  const inputs = new Map<string, IReplayInput>();
  const performerSet = new Set(performers);
  for (let i = 0; i < props.length; ++i) {
    const prop = props[i]!;
    if (!prop.soft) continue;
    const path = ["props", i, "soft"];
    const soft = structuredClone(prop.soft) as NonNullable<IAutoMovieMotionPerformance.IProp["soft"]>;
    const wearer = soft.type === "clothFollow" ? soft.wearer : undefined;
    if (wearer !== undefined && !performerSet.has(wearer)) {
      errors.push(...motionFailure("motion.soft", "service", prop.id, "a resolved cloth or lattice and wearer",
        "This material requires an unavailable rest mesh or attachment.", path).errors);
      continue;
    }
    const resolved = resolveMaterial(base, props, prop, soft, path, source);
    if (!resolved.success) {
      errors.push(...resolved.errors);
      continue;
    }
    const { domain, span } = resolved.value;
    if (unavailable?.size && ((wearer !== undefined && unavailable.has(wearer)) ||
        domain.anchors.some(({ binding }) => binding && unavailable.has(
          binding.kind === "node" ? binding.node : binding.actor)) ||
        domain.colliders.some((row) => row.kind === "body-capsule" && unavailable.has(row.actor)) ||
        (domain.type === "lattice" && domain.skin && unavailable.has(domain.skin.actor)))) {
      errors.push(...motionFailure("motion.soft", "reference", prop.id, "a completed physical boundary",
        "A participant in this material failed physical preparation.", path).errors);
      continue;
    }
    const boundaries = boundariesFor(domain, base, path, performers, span);
    if (!boundaries.success) {
      errors.push(...boundaries.errors);
      continue;
    }
    const input: IReplayInput = { domain, boundaries: boundaries.value };
    const result = query ? query(input, path) : { success: true as const, value: integrateReplay(input) };
    if (!result.success) {
      errors.push(...result.errors);
      continue;
    }
    const history = result.value;
    if (!history.success) {
      for (const issue of history.errors) {
        const index = /^boundaries\[(\d+)\]/.exec(issue.path);
        errors.push({ ...issue, domain: "compiler", producer: "motion.soft", segments: [...path, issue.path],
          sources: [], iterations: [], feasible: issue.feasible ?? undefined,
          location: { subject: prop.id, filmTime: index ? Number(index[1]) * domain.solver.fixedStepDuration : 0 } });
      }
      continue;
    }
    materials.set(prop.id, bindMaterial(domain, history.value, wearer));
    if (domain.type === "indexed-cloth") inputs.set(prop.id, input);
  }
  if (!materials.size) return errors.length ? { success: false, value: base, errors } : { success: true, value: base };
  const value = preparePerformanceReader(base, base.interval, (instant) => {
    const result = base.read(instant);
    if (!result.success) return result;
    const effects: Reader.IEffect[] = result.value.effects.slice();
    for (const [subject, material] of materials)
      effects.push({ type: "cloth", subject, surface: material.surface(instant.filmSecond) });
    return { success: true, value: { ...result.value, effects } };
  }, base, { declarations: props, sites: new Map(), ...retainedPropsOf(base), materials: inputs });
  const { start, end } = base.interval;
  function active(prop: string, { filmSecond, side }: Reader.IInstant) {
    return filmSecond >= start && filmSecond <= end && !(filmSecond === start && side === "left") &&
      !(filmSecond === end && side === "right") ? materials.get(prop)?.replay : undefined;
  }
  value.soft = (prop, instant) => {
    const domain = active(prop, instant);
    return domain ? { success: true, value: domain.positions(instant.filmSecond) } : base.soft(prop, instant);
  };
  value.softRim = (prop, rim, instant) => {
    const points = active(prop, instant)?.rim(rim, instant.filmSecond);
    return points ? { success: true, value: points } : base.softRim(prop, rim, instant);
  };
  value.softLoad = (prop, performer, side, instant) => {
    const domain = active(prop, instant);
    return domain && performerSet.has(performer)
      ? { success: true, value: domain.load(performer, side, instant.filmSecond) }
      : base.softLoad(prop, performer, side, instant);
  };
  value.garment = (selection) => {
    const material = materials.get(selection.subject);
    const support = material?.wearer;
    if (!material || !support) return base.garment(selection);
    return { success: true, value: { ...selection, start, end, sample(time) {
      return time >= start && time <= end ? { time, support, surface: material.surface(time) } : null;
    } } };
  };
  return errors.length ? { success: false, value, errors } : { success: true, value };
}
