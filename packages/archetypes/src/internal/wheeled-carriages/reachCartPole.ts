import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

import { placeCart } from "./placeCart";

type Measure = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeCart.Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  AutoMovieArchetypeCart.Dimension
>;

/**
 * The far end of a pole that leaves `from` ahead: it is `length` metres long and
 * ends at `height` metres above the ground, so it is turned from level about
 * the axle's line by the least turn that brings its end to that height, up or
 * down. `from` stands as the carrier does.
 */
export function reachCartPole(
  from: Anchor,
  length: Measure,
  height: Measure,
): Anchor {
  return {
    ...from,
    until: {
      about: { x: -1, y: 0, z: 0 },
      point: { x: 0, y: 0, z: length },
      plane: placeCart(0, height, 0),
      shortest: true,
    },
    reach: { z: length },
  };
}
