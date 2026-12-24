import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel,
  IAutoMovieGarmentCut,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieSoftAnchor,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigsOf } from "../performance/retainedRigs";
import type { IPlayedMaterial } from "./IPlayedMaterial";
import type { IReplayInput } from "./IReplayInput";
import { bindMaterial } from "./bindMaterial";
import { boundariesFor } from "./boundariesFor";
import { integrateReplay } from "./integrateReplay";
import { layGarment } from "./layGarment";
import { playMaterials } from "./playMaterials";
import { prepareWornGarment } from "./prepareWornGarment";
import { readGarmentLayer } from "./readGarmentLayer";
import { resolveMaterial } from "./resolveMaterial";
import { softBindingOwner } from "./softBindingOwner";

/**
 * Integrate every soft prop of a performance and read it back at any instant.
 *
 * The layers of one dressing on one wearer are solved from the skin outward, and each
 * rests on the ones under it.
 */
export function prepareMaterials(
  base: Reader,
  props: IPerformanceSnapshot["props"],
  performers: readonly string[],
  query?: (
    input: IReplayInput,
    path: (string | number)[],
  ) => IAutoMovieResult<ReturnType<typeof integrateReplay>, Finding, null>,
  unavailable?: ReadonlySet<string>,
  source?: { model: Pick<IAutoMovieCompilerModel, "product">; selection: IPerformanceSnapshot["selection"] },
): Binding {
  const errors: Finding[] = [];
  const materials = new Map<string, IPlayedMaterial>();
  const inputs = new Map<string, { input: IReplayInput; below: readonly Garment.ILayer[]; cut?: IAutoMovieGarmentCut }>();
  const tasks: ITask[] = [];
  const worns: IWearing[] = [];
  const performerSet = new Set(performers);
  const rigs = rigsOf(base);
  for (let i = 0; i < props.length; ++i) {
    const prop = props[i]!;
    // No law plays the give of a declared part yet. Left out in silence it would read as played.
    if (prop.yields) {
      errors.push(...motionFailure("motion.soft", "service", prop.id, "a prop whose parts stay rigid",
        "The yielding parts of this prop have no playback law.", ["props", i, "yields"]).errors);
      continue;
    }
    if (!prop.soft) continue;
    const path = ["props", i, "soft"];
    const soft = structuredClone(
      prop.soft,
    ) as NonNullable<IAutoMovieMotionPerformance.IProp["soft"]>;
    const wearer = soft.type === "clothFollow" ? soft.wearer : undefined;
    const wearing: IWearing | undefined = soft.type === "clothFollow" && soft.cloth.type === "layer"
      ? {
          prop: prop.id,
          wearer: soft.wearer,
          dressing: soft.cloth.dressing.id,
          layer: soft.cloth.layer,
          inner: [],
          below: [],
        }
      : undefined;
    if (wearing) worns.push(wearing);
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
    let domain = resolved.value.domain;
    const span = resolved.value.span;
    let grips: Map<number, boundariesFor.IMaterialGrip[]> | undefined;
    for (let c = 0; c < base.contacts.length; ++c) {
      const contact = base.contacts[c]!;
      if (contact.kind !== "grip" || contact.support.kind !== "prop"
          || contact.support.subject !== prop.id
          || contact.support.materialParticle === undefined
          || (contact.part !== "leftHand" &&
            contact.part !== "rightHand")) continue;
      const particle = contact.support.materialParticle;
      const socket = contact.part === "leftHand" ? "gripLeft" : "gripRight";
      const site = rigs?.get(contact.performer)?.sites.get(socket);
      const pos = site?.frame.position;
      const offset = pos
        ? { x: pos.x, y: pos.y, z: pos.z }
        : { x: 0, y: 0, z: 0 };
      grips ??= new Map();
      let list = grips.get(particle);
      if (!list) {
        list = [];
        grips.set(particle, list);
      }
      list.push({
        start: contact.start,
        end: contact.end,
        actor: contact.performer,
        bone: contact.part,
        offset,
      });
    }
    if (grips) {
      const existingParticles = new Set<number>();
      const existingIds = new Set<string>();
      for (let a = 0; a < domain.anchors.length; ++a) {
        const anchor = domain.anchors[a]!;
        existingParticles.add(anchor.particle);
        existingIds.add(anchor.id);
      }
      const added: IAutoMovieSoftAnchor[] = [];
      for (const [particle, windows] of grips) {
        if (existingParticles.has(particle)) {
          grips.delete(particle);
          continue;
        }
        const first = windows[0]!;
        let anchorId = `grip-${first.actor}-${first.bone}-${particle}`;
        let suffix = 1;
        while (existingIds.has(anchorId)) {
          anchorId = `grip-${first.actor}-${first.bone}-${particle}-${suffix}`;
          ++suffix;
        }
        existingIds.add(anchorId);
        added.push({
          id: anchorId,
          particle,
          position: null,
          binding: {
            kind: "actor-bone",
            actor: first.actor,
            bone: first.bone,
            offset: first.offset,
          },
        });
      }
      if (added.length) {
        domain = { ...domain, anchors: [...domain.anchors, ...added] };
      }
      if (!grips.size) grips = undefined;
    }
    let unavailableGrip = false;
    if (unavailable?.size && grips) {
      for (const windows of grips.values()) {
        for (let g = 0; g < windows.length; ++g) {
          if (unavailable.has(windows[g]!.actor)) {
            unavailableGrip = true;
            break;
          }
        }
        if (unavailableGrip) break;
      }
    }
    if (unavailable?.size && (unavailableGrip || (wearer !== undefined &&
      unavailable.has(wearer)) ||
        domain.anchors.some(({ binding }) => binding && unavailable.has(softBindingOwner(binding))) ||
        domain.colliders.some((row) => row.kind === "body-capsule" && unavailable.has(row.actor)) ||
        (domain.type === "lattice" &&
          domain.skin &&
          unavailable.has(domain.skin.actor)))) {
      errors.push(...motionFailure("motion.soft", "reference", prop.id, "a completed physical boundary",
        "A participant in this material failed physical preparation.", path).errors);
      continue;
    }
    const boundaries = boundariesFor(
      domain,
      base,
      path,
      performers,
      span,
      undefined,
      grips,
    );
    if (!boundaries.success) {
      errors.push(...boundaries.errors);
      continue;
    }
    const input: IReplayInput = { domain, boundaries: boundaries.value };
    if (
      wearing &&
      soft.type === "clothFollow" &&
      soft.cloth.type === "layer" &&
      source &&
      domain.type === "indexed-cloth"
    ) {
      const { scope } = resolved.value;
      const fitted = readGarmentLayer(
        source.model,
        soft.cloth,
        [...path, "cloth"],
        scope,
      );
      if (!fitted.success) {
        errors.push(...fitted.errors);
        continue;
      }
      const worn = prepareWornGarment({
        model: source.model,
        reader: base,
        wearer: soft.wearer,
        fit: soft.cloth,
        domain,
        boundaries: boundaries.value,
        path: [...path, "cloth"],
        scope,
      });
      if (!worn.success) {
        errors.push(...worn.errors);
        continue;
      }
      input.worn = worn.value;
      wearing.inner = fitted.value.inner;
      wearing.input = input;
      wearing.cut = fitted.value.layer.cut;
    }
    tasks.push({ prop: prop.id, path, input, wearer, wearing });
  }
  tasks.sort(
    (a, b) => (a.wearing?.inner.length ?? 0) - (b.wearing?.inner.length ?? 0),
  );
  for (const { prop, path, input, wearer, wearing } of tasks) {
    const { domain } = input;
    if (wearing) {
      const under = worns
        .filter((row) => row.wearer === wearing.wearer && row.dressing === wearing.dressing && wearing.inner.includes(row.layer))
        .sort((a, b) => wearing.inner.indexOf(b.layer) - wearing.inner.indexOf(a.layer));
      const missing = under.find((row) => !row.surface);
      if (missing) {
        errors.push(...motionFailure("motion.soft", "reference", prop, "a solved garment underneath",
          `The garment ${missing.prop} under this one has no solved motion.`, path).errors);
        continue;
      }
      const dt = domain.solver.fixedStepDuration;
      const uneven = under.find(
        (row) => row.input!.domain.solver.fixedStepDuration !== dt,
      );
      if (uneven) {
        errors.push(...motionFailure("motion.soft", "range", dt,
          `the step of ${uneven.prop}, ${uneven.input!.domain.solver.fixedStepDuration} s`,
          "Garments of one dressing touch each other at common steps.", [...path, "cloth", "solver"]).errors);
        continue;
      }
      wearing.below = under.map((row) => row.surface!);
      if (under.length) input.under = under[0]!.input;
    }
    const below = wearing?.below ?? [];
    const result = query
      ? query(input, path)
      : { success: true as const, value: integrateReplay(input, below) };
    if (!result.success) {
      errors.push(...result.errors);
      continue;
    }
    const history = result.value;
    if (!history.success) {
      for (const issue of history.errors) {
        const index = /^boundaries\[(\d+)\]/.exec(issue.path);
        errors.push({
          ...issue,
          domain: "compiler",
          producer: "motion.soft",
          segments: [...path, issue.path],
          sources: [],
          iterations: [],
          feasible: issue.feasible ?? undefined,
          location: {
            subject: prop,
            filmTime: index
              ? Number(index[1]) * domain.solver.fixedStepDuration
              : 0,
          },
        });
      }
      continue;
    }
    if (wearing)
      wearing.surface = layGarment(input, history.value) ?? undefined;
    materials.set(prop, bindMaterial(input, history.value, wearer));
    if (domain.type === "indexed-cloth")
      inputs.set(prop, { input, below, ...(wearing?.cut && { cut: wearing.cut }) });
  }
  if (!materials.size)
    return errors.length ? { success: false, value: base, errors } : { success: true, value: base };
  const value = playMaterials(base, props, performerSet, materials, inputs);
  return errors.length
    ? { success: false, value, errors }
    : { success: true, value };
}

type Binding = IAutoMovieResult<Reader, Finding, Reader | null>;

/** A staged layer of a dressing, solved after every layer under it. */
interface IWearing {
  readonly prop: string;
  readonly wearer: string;
  readonly dressing: string;
  readonly layer: string;
  /** Ids of the layers under it, from the skin outward. */
  inner: readonly string[];
  input?: IReplayInput;
  /** What it is sewn from, once it has been read. */
  cut?: IAutoMovieGarmentCut;
  /** Its solved surface, once it has one. */
  surface?: Garment.ILayer;
  /** The solved layers under it, from the next inward to the skin. */
  below: readonly Garment.ILayer[];
}

/** One material whose boundaries are ready. */
interface ITask {
  readonly prop: string;
  readonly path: (string | number)[];
  readonly input: IReplayInput;
  readonly wearer: string | undefined;
  readonly wearing: IWearing | undefined;
}
