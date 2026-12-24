import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { CarDimension } from "./CarDimension";
import type { ICarSheet } from "./ICarSheet";

/**
 * A level sheet, whose outline runs in the car's plan: X along the car from the
 * middle of the wheelbase and Y across it.
 */
export function declareCarDeck(
  sheet: Omit<IAutoMovieModelElement, "shape"> & {
    /** Its right edge from the rear on: places along the car and their half widths. */
    edge: readonly (readonly [z: Bind<number>, half: Bind<number>])[];

    /** Its upper face above the ground. */
    top: Bind<number>;

    /** Its lower face above the ground. */
    bottom: Bind<number>;
  },
): ICarSheet {
  const { edge, top, bottom, ...part } = sheet;
  return {
    part: {
      ...part,
      shape: {
        type: "extrusion",
        outer: [
          ...edge.map(([x, y]) => ({ x, y: scaled(-1, y) })),
          ...[...edge].reverse().map(([x, y]) => ({ x, y })),
        ],
        depth: difference(top, bottom),
      },
    },
    connection: {
      parent: {
        part: null,
        offset: { y: top },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      child: { part: part.id, align: { z: "max" } },
    },
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
