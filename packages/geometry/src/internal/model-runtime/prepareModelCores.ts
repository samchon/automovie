import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IModelRecord } from "./IModelRecord";
import type { IPlacedCore } from "./IPlacedCore";
import { invertFrame } from "./invertFrame";
import { packPlace } from "./packPlace";

/**
 * Prepare the solids of a model's parts for questions of distance in any pose.
 *
 * Each solid is prepared in the model at rest at the first question about its part, and a
 * pose only places it. Solids that a channel changes are prepared once for each array that
 * the pose gives.
 *
 * @returns Takes a part's place in the drawing order, the part as it is posed and its solids
 *   in the model at rest, the stored ones unless the pose gives others. A part without a
 *   collider has none.
 */
export function prepareModelCores(
  record: Pick<IModelRecord, "model" | "solids">,
): (
  index: number,
  part: IAutoMovieModelPart,
  shapes?: readonly IAutoMoviePhysicalShape[],
) => readonly IPlacedCore[] {
  const stored: Map<number, readonly IAutoMoviePhysicalShape[]> = new Map();
  const inverses: Map<number, IAutoMovieTransform> = new Map();
  const known: WeakMap<readonly IAutoMoviePhysicalShape[], readonly ISeparationCore[]> =
    new WeakMap();
  return (index, part, shapes = solidsOf(index)) => {
    if (shapes.length === 0) return [];
    let cores: readonly ISeparationCore[] | undefined = known.get(shapes);
    if (cores === undefined) {
      cores = shapes.map(prepareSeparationCore);
      known.set(shapes, cores);
    }
    const rest: IAutoMovieModelPart = record.model.parts[index]!;
    let place: Float64Array;
    if (part === rest) place = packPlace(identity());
    else {
      let inverse: IAutoMovieTransform | undefined = inverses.get(index);
      if (inverse === undefined) {
        inverse = invertFrame(rest.transform ?? identity());
        inverses.set(index, inverse);
      }
      place = packPlace(compose(part.transform ?? identity(), inverse));
    }
    return cores.map((core) => ({ core, place }));
  };

  function solidsOf(index: number): readonly IAutoMoviePhysicalShape[] {
    let solids: readonly IAutoMoviePhysicalShape[] | undefined = stored.get(index);
    if (solids === undefined) {
      const { id }: IAutoMovieModelPart = record.model.parts[index]!;
      solids = Object.hasOwn(record.solids, id) ? record.solids[id]! : [];
      stored.set(index, solids);
    }
    return solids;
  }
}
