import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";

/**
 * The rear side door's edge over the wheel, a lip outside the arch: a straight
 * line that touches the lip's round, from the floor up to the door's trailing
 * edge. `x` is the place across the car.
 *
 * @param gap How far ahead of the opening's edge the line runs, for the leaf's own edge.
 */
export function cutCarRearDoor(
  l: ICarLayout,
  x: Bind<number>,
  gap: IAutoMovieModelDeclaration.IExpression<never> = 0,
): Record<"foot" | "head", Bind<IAutoMovieModelAnchor>> {
  const from: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: { x, y: l.arch.height, z: l.arch.rear },
    turn: { x: scaled(-1, l.d.rearDoorCut) },
    reach: { z: sum(l.arch.radius, sum<never>(l.build.sheet.lip, gap)) },
  };
  return {
    foot: {
      part: null,
      cast: {
        from,
        stop: { plane: { part: null, offset: { y: l.floor } }, behind: true },
      },
    },
    head: {
      part: null,
      cast: {
        from,
        stop: {
          plane: {
            part: null,
            offset: { z: sum(l.z.doorEnd, gap) },
            turn: { x: 90 },
          },
          behind: true,
        },
      },
    },
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
