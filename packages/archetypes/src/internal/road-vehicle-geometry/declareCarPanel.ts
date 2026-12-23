import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import { viewCarAnchor } from "./viewCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, CarDimension>;

/** One sheet and the connection that sets it. */
interface ISheet {
  part: Node<IAutoMovieModelElement>;
  connection: Node<IAutoMovieModelConnection>;
}

/** A sheet's id and look. */
type Sheet = Omit<IAutoMovieModelElement, "shape"> & {
  outer: readonly Bind<IAutoMovieModelOutlinePoint>[];
};

/**
 * An upright sheet along the car, whose outline runs in the car's side view: X
 * along the car from the middle of the wheelbase and Y up from the ground. A
 * corner given as an anchor is a place of the car, read in that view.
 */
export function declareCarPanel(
  sheet: Sheet & {
    /** The side it stands on: 1 for `+X`. */
    sign: -1 | 1;

    /** Its inner face, from the centre line. */
    inside: Bind<number>;

    thickness: Bind<number>;
  },
): ISheet {
  const { outer, sign, inside, thickness, ...part } = sheet;
  return {
    part: { ...part, shape: {
        type: "extrusion",
        outer: outer.map((corner) => ("part" in corner ? viewCarAnchor(corner) : corner)),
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

/**
 * A level sheet, whose outline runs in the car's plan: X along the car from the
 * middle of the wheelbase and Y across it.
 */
export function declareCarDeck(
  sheet: Omit<Sheet, "outer"> & {
    /** Its right edge from the rear on: places along the car and their half widths. */
    edge: readonly (readonly [z: Bind<number>, half: Bind<number>])[];

    /** Its upper face above the ground. */
    top: Bind<number>;

    /** Its lower face above the ground. */
    bottom: Bind<number>;
  },
): ISheet {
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
