import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

import type { IRetainedProps } from "../../performance/retainedProps/IRetainedProps";
import { layGarment } from "../../playback/layGarment";
import type { IGarmentBranch } from "./IGarmentBranch";
import type { IGarmentKey } from "./IGarmentKey";
import { replayBranch } from "./replayBranch";

/**
 * Solve every garment over a worked one again, from the next one outward.
 *
 * Each garment was staged on the ones under it. A garment that rests on a changed one
 * changes too, and so do those over it. They rest on the surface that the keys show, not
 * on what a solver gave before the movement changed it.
 *
 * @param materials The staged materials, each after the garments under it.
 * @param id The domain of the worked garment.
 */
export function replayCovers(
  materials: NonNullable<IRetainedProps["materials"]>,
  id: string,
  { keys, solved }: IGarmentBranch & { readonly solved: IGarmentBranch.ISolved },
): IAutoMovieResult<ReadonlyMap<string, IGarmentBranch & { readonly solved: IGarmentBranch.ISolved }>, IAutoMovieConstraintError, null> {
  const covers: Map<string, IGarmentBranch & { readonly solved: IGarmentBranch.ISolved }> = new Map();
  const staged = [...materials.values()].flatMap(({ below }) => below).find(
    (layer) => layer.id === id,
  );
  // Nothing rests on it.
  if (!staged) return { success: true, value: covers };
  const changed: Map<string, Garment.ILayer> = new Map([
    [id, show(layGarment(solved.input, solved.history) ?? staged, keys)],
  ]);
  for (const [prop, { input, below }] of materials) {
    if (!below.some((layer) => changed.has(layer.id))) continue;
    const result = replayBranch(
      { input, below: below.map((layer) => changed.get(layer.id) ?? layer) },
      input.boundaries.slice(0, solved.history.frames.length),
      keys,
    );
    if (!result.success)
      return { ...result, errors: result.errors.map((error) => ({ ...error, path: `over[${prop}].${error.path}` })) };
    covers.set(prop, result.value);
    const layer = layGarment(input, result.value.solved.history);
    if (layer) changed.set(layer.id, layer);
  }
  return { success: true, value: covers };
}

/** Lay a garment where the keys show it at each of its steps. */
function show(
  layer: Garment.ILayer,
  keys: readonly IGarmentKey[],
): Garment.ILayer {
  const frames: Float64Array[] = [...layer.history.frames];
  let last: number = -1;
  // The first key of a step is the one on its boundary.
  for (const { step, positions } of keys) {
    if (step === last) continue;
    frames[step] = Float64Array.from(positions);
    last = step;
  }
  return { ...layer, history: { ...layer.history, frames } };
}
