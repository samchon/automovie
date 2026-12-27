import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelMount } from "../model-runtime/IModelMount";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { clearanceShift } from "./clearanceShift";
import { clearanceSolid } from "./clearanceSolid";
import { placementSolids } from "./placementSolids";

/**
 * How far a mounted model moves until it keeps the gap from parts of its wearer.
 *
 * What is only drawn of it meets nothing.
 *
 * @param at Where it is mounted before it moves.
 */
export function mountClearance(
  parts: Iterable<IModelPlacement>, at: IAutoMovieTransform, { solids, ...clear }: IModelMount.IClear,
): IAutoMovieVector3 {
  const still = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return clearanceShift(
    [...parts].filter(({ element }) => !element.drawn && element.shape.type !== "skin").map(
      (item) => {
        const frame: IAutoMovieTransform = compose(at, item.frame);
        return {
          id: item.element.id,
          origin: frame.translation,
          solids: placementSolids(item, frame, item.forms, item.element.id),
        };
      },
    ),
    solids.map(({ part, shape }) =>
      clearanceSolid(
        part,
        of(shape.transform.position, shape.transform.rotation),
        { frame: identity(), solid: { ...shape, transform: still } },
      ),
    ),
    clear,
    [...new Set(solids.map(({ part }) => part))],
  );
}
