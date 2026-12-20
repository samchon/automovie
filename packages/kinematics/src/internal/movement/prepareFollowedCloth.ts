import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerModel,
  IAutoMovieMotionGarmentFit,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { prepareGarmentDomain } from "../playback/prepareGarmentDomain";
import { boundariesFor } from "../playback/boundariesFor";
import { movementFinding } from "./movementFinding";

/** Solve against the same world-space pins and colliders as a staged garment. */
export function prepareFollowedCloth(
  model: Pick<IAutoMovieCompilerModel, "product">,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementClothFollow>,
  performance: IAutoMoviePerformanceReader,
): IAutoMovieMotionMovementOutput["value"] {
  const { wearer, cloth } = movement;
  const { start, end } = performance.interval;
  const entry = performance.read({ filmSecond: start });
  if (!entry.success) return { success: false, value: null, errors: entry.errors.map((cause) =>
    movementFinding(occurrence, "wearer", wearer, cause.reason, "service", cause)) };
  const performers = entry.value.performers.map(({ id }) => id);
  if (start !== 0 || !performers.includes(wearer))
    return { success: false, value: null, errors: [movementFinding(occurrence, "wearer", wearer,
      "The cloth needs the wearer's performance from step zero.")] };
  let domain: IAutoMovieMotionIndexedCloth;
  if (cloth.type === "indexed-cloth") domain = structuredClone(cloth) as IAutoMovieMotionIndexedCloth;
  else {
    if (cloth.dressing.type !== "reference")
      return { success: false, value: null, errors: [movementFinding(occurrence, "cloth.dressing", cloth.dressing.id,
        "The standalone layer needs a named dressing in the placement.", "service")] };
    const resolved = prepareGarmentDomain(model, performance, cloth.layer, wearer,
      structuredClone(cloth) as IAutoMovieMotionGarmentFit, ["cloth"], undefined, entry);
    if (!resolved.success) return { success: false, value: null, errors: resolved.errors.map((cause) =>
      movementFinding(occurrence, "cloth", cause.value, cause.reason, "parameter", cause)) };
    domain = resolved.value;
  }
  const boundaries = boundariesFor(domain, performance, ["cloth"], performers, undefined, entry);
  if (!boundaries.success) return { success: false, value: null, errors: boundaries.errors.map((cause) =>
    movementFinding(occurrence, "cloth", cause.value, cause.reason, "parameter", cause)) };
  const prepared = Soft.prepareReplay(domain, boundaries.value);
  if (!prepared.success) return { success: false, value: null, errors: prepared.errors.map((cause) =>
    ({ ...cause, sources: [], segments: [...occurrence.path, "cloth", cause.path], iterations: occurrence.iterations })) };
  const stepAt = Soft.prepareSoftBodyStepAt(domain);
  const replay = prepared.value;
  return { success: true, value: { bodies: [], cloth(time) {
    const t: number = Math.min(end, Math.max(start, time));
    return { step: stepAt(t), positions: replay.positions(t) };
  } } };
}
