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
 * pose only places it.
 *
 * @returns Takes a part's place in the drawing order and the part as it is posed. A part
 *   without a collider has none.
 */
export function prepareModelCores(
  record: Pick<IModelRecord, "model" | "solids">,
): (index: number, part: IAutoMovieModelPart) => readonly IPlacedCore[] {
  interface IRest {
    readonly cores: readonly ISeparationCore[];
    readonly inverse: IAutoMovieTransform;
  }
  const known: Map<number, IRest> = new Map();
  return (index, part) => {
    let rest: IRest | undefined = known.get(index);
    if (rest === undefined) {
      const { id, transform }: IAutoMovieModelPart = record.model.parts[index]!;
      const solids: readonly IAutoMoviePhysicalShape[] = Object.hasOwn(
        record.solids,
        id,
      )
        ? record.solids[id]!
        : [];
      rest =
        { cores: solids.map(prepareSeparationCore), inverse: invertFrame(transform ?? identity()) };
      known.set(index, rest);
    }
    if (rest.cores.length === 0) return [];
    const place: Float64Array = packPlace(
      part === record.model.parts[index]
        ? identity()
        : compose(part.transform ?? identity(), rest.inverse),
    );
    return rest.cores.map((core) => ({ core, place }));
  };
}
