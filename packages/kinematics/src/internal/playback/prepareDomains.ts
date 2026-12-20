import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieConstraintError,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionLattice,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieSoftBodyResolvedCapsule,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareWindows } from "./installSimulation";

interface IReplayInput {
  domain: IAutoMovieMotionIndexedCloth | IAutoMovieMotionLattice;
  boundaries: Boundary[];
}

type History = IAutoMovieResult<Soft.IHistory, IAutoMovieConstraintError, null>;
type Binding = IAutoMovieResult<Reader, Finding, Reader | null>;

function integrate({ domain, boundaries }: IReplayInput): History {
  const result = Soft.prepareReplay(domain, boundaries);
  return result.success ? { success: true, value: result.value.history } : result;
}

export function installReplay(registry: IAutoMovieCompilerRegistry) {
  return registry.register<IReplayInput, History, string, "content">({
    name: "motion.soft", keying: "content",
    execute: (context, { input }) => ({
      success: true, value: context.service("physics.soft", integrate, input),
    }),
  });
}

function boundariesFor(
  domain: IReplayInput["domain"], reader: Reader, path: (string | number)[],
): IAutoMovieResult<Boundary[], Finding, null> {
  const { fixedStepDuration: dt, maxSteps } = domain.solver;
  const end = reader.interval.end;
  const last = Soft.prepareSoftBodyStepAt(domain)(end);
  if (!(dt > 0 && Number.isSafeInteger(last) && last >= 0 && last <= maxSteps && last < 2 ** 32 - 1))
    return motionFailure("motion.soft", "budget", last, "a covered fixed-step interval",
      "The soft solver clock exceeds its declared budget.", path);
  const moving = domain.anchors.filter((row) => row.binding);
  const colliders = domain.colliders.filter((row) => row.kind === "body-capsule");
  const skin = domain.type === "lattice" ? domain.skin : undefined;
  const boundaries: Boundary[] = [];
  for (let step = 0; step <= last; ++step) {
    const filmSecond = Math.min(end, step * dt);
    const anchors: IAutoMovieSoftBodyResolvedAnchor[] = [];
    const capsules: IAutoMovieSoftBodyResolvedCapsule[] = [];
    if (!moving.length && !colliders.length && !skin) {
      boundaries.push({ step, anchors, capsules });
      continue;
    }
    const result = reader.read({ filmSecond });
    if (!result.success) return result;
    const actors = new Map(result.value.performers.map((row) => [row.id, row]));
    function bone(id: string, name: AutoMovieHumanoidBone): Frame | undefined {
      const actor = actors.get(id);
      const local = actor?.bones?.[Index[name]];
      return actor && local ? Rigid.prepareCompose(actor.root)({
        position: local.worldPosition, rotation: local.worldRotation,
      }) : undefined;
    }
    function missing(subject: string): IAutoMovieResult.IFailure<null, Finding> {
      const failure = motionFailure("motion.soft", "reference", subject, "an available material boundary",
        "A moving anchor, skin or collider has no posed owner.", path);
      return { ...failure, errors: failure.errors.map((row) => ({
        ...row, location: { subject, filmTime: filmSecond },
      })) };
    }
    for (const { particle, binding } of moving) {
      if (!binding) continue;
      const owner = binding.kind === "node" ? binding.node : binding.actor;
      let frame = binding.kind === "node" ? actors.get(owner)?.root : bone(owner, binding.bone);
      if (!frame && binding.kind === "node") {
        const prop = reader.prop(owner, { filmSecond });
        if (prop.success) frame = prop.value;
      }
      if (!frame) return missing(owner);
      anchors.push({ particle, position: Rigid.preparePoint(frame)(binding.offset) });
    }
    for (const { id, actor, capsule } of colliders) {
      const from = bone(actor, capsule.from);
      const to = bone(actor, capsule.to);
      if (!from || !to) return missing(actor);
      capsules.push({ id, from: from.position, to: to.position, radius: capsule.radius });
    }
    if (skin) {
      const actor = actors.get(skin.actor);
      if (!actor?.bones) return missing(skin.actor);
      const place = Rigid.prepareCompose(actor.root);
      const bones: IAutoMovieResolvedBone[] = [];
      for (const row of actor.bones) if (row) {
        const world = place({ position: row.worldPosition, rotation: row.worldRotation });
        bones.push({ ...row, worldPosition: world.position, worldRotation: world.rotation });
      }
      boundaries.push({ step, anchors, capsules, bones });
    } else boundaries.push({ step, anchors, capsules });
  }
  return { success: true, value: boundaries };
}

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
      for (let i = 0; i < positions.length; ++i)
        positions[i] = positions[i]! * (1 - fraction) + next[i]! * fraction;
    }
    return draw({ step, positions });
  }
  return { replay, surface, wearer };
}

export function prepareDomains(
  request: IAutoMovieCompilerRequest,
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  replay?: ReturnType<typeof installReplay>,
): Binding {
  const unavailable = new Set<string>();
  const physical = prepareWindows(request, snapshot, reader, unavailable);
  if (!physical.value) return physical;
  const cloth = prepareMaterials(physical.value, snapshot.props, snapshot.timing.performers,
    replay ? (input, path) => request.run({ segments: path }, (context) =>
      replay(context, { type: "content", input })) : undefined, unavailable);
  if (physical.success) return cloth;
  return { success: false, value: cloth.value, errors: [...physical.errors, ...(cloth.success ? [] : cloth.errors)] };
}

export function prepareMaterials(
  base: Reader,
  props: IPerformanceSnapshot["props"],
  performers: readonly string[],
  query?: (input: IReplayInput, path: (string | number)[]) => IAutoMovieResult<History, Finding, null>,
  unavailable?: ReadonlySet<string>,
): Binding {
  const errors: Finding[] = [];
  const materials = new Map<string, ReturnType<typeof bindMaterial>>();
  for (const [i, prop] of props.entries()) {
    if (!prop.soft) continue;
    const path = ["props", i, "soft"];
    const soft = structuredClone(prop.soft) as NonNullable<IAutoMovieMotionPerformance.IProp["soft"]>;
    const domain = soft.type === "clothFollow" ? soft.cloth : soft;
    const wearer = soft.type === "clothFollow" ? soft.wearer : undefined;
    if ((domain.type !== "indexed-cloth" && domain.type !== "lattice") ||
        (wearer !== undefined && !performers.includes(wearer))) {
      errors.push(...motionFailure("motion.soft", "service", prop.id, "a resolved cloth or lattice and wearer",
        "This material requires an unavailable rest mesh or attachment.", path).errors);
      continue;
    }
    if (unavailable?.size && ((wearer !== undefined && unavailable.has(wearer)) ||
        domain.anchors.some(({ binding }) => binding && unavailable.has(
          binding.kind === "node" ? binding.node : binding.actor)) ||
        domain.colliders.some((row) => row.kind === "body-capsule" && unavailable.has(row.actor)) ||
        (domain.type === "lattice" && domain.skin && unavailable.has(domain.skin.actor)))) {
      errors.push(...motionFailure("motion.soft", "reference", prop.id, "a completed physical boundary",
        "A participant in this material failed physical preparation.", path).errors);
      continue;
    }
    const boundaries = boundariesFor(domain, base, path);
    if (!boundaries.success) {
      errors.push(...boundaries.errors);
      continue;
    }
    const input: IReplayInput = { domain, boundaries: boundaries.value };
    const result = query ? query(input, path) : { success: true as const, value: integrate(input) };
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
  }
  if (!materials.size) return errors.length ? { success: false, value: base, errors } : { success: true, value: base };
  const value = preparePerformanceReader(base, base.interval, (instant) => {
    const result = base.read(instant);
    if (!result.success) return result;
    const effects: Reader.IEffect[] = [...result.value.effects];
    for (const [subject, material] of materials)
      effects.push({ type: "cloth", subject, surface: material.surface(instant.filmSecond) });
    return { success: true, value: { ...result.value, effects } };
  }, base);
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
    return domain && performers.includes(performer)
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
