import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import type { ICarSheet } from "./ICarSheet";
import { viewCarAnchor } from "./viewCarAnchor";

/**
 * An upright sheet along the car, whose outline runs in the car's side view: X
 * along the car from the middle of the wheelbase and Y up from the ground. A
 * corner given as an anchor is a place of the car, read in that view.
 */
export function declareCarPanel(
  sheet: Omit<IAutoMovieModelElement, "shape"> & {
    outer: readonly Bind<IAutoMovieModelOutlinePoint>[];

    /** The openings through it, in the same view. */
    holes?: readonly (readonly Bind<IAutoMovieModelOutlinePoint>[])[];

    /** The side it stands on: 1 for `+X`. */
    sign: -1 | 1;

    /** Its inner face, from the centre line. */
    inside: Bind<number>;

    thickness: Bind<number>;
  },
): ICarSheet {
  const { outer, holes, sign, inside, thickness, ...part } = sheet;
  const view = (
    corner: Bind<IAutoMovieModelOutlinePoint>,
  ): Bind<IAutoMovieModelOutlinePoint> =>
    "part" in corner ? viewCarAnchor(corner) : corner;
  return {
    part: {
      ...part,
      shape: {
        type: "extrusion",
        outer: outer.map(view),
        ...(holes && { holes: holes.map((hole) => hole.map(view)) }),
        depth: thickness,
      },
    },
    connection: {
      parent: {
        part: null,
        offset: { x: scaled(sign, sum(inside, scaled(0.5, thickness))) },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      child: { part: part.id },
    },
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
