import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/**
 * The rear side door's edge over the wheel, a lip outside the arch: a straight
 * line that touches the lip's round, from the floor up to the door's trailing
 * edge. `x` is the place across the car.
 */
export function cutCarRearDoor(
  l: ICarLayout,
  x: Bind<number>,
): Record<"foot" | "head", Bind<IAutoMovieModelAnchor>> {
  const from: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: { x, y: l.arch.height, z: l.arch.rear },
    turn: { x: scaled(-1, l.d.rearDoorCut) },
    reach: { z: sum(l.arch.radius, CAR_SHEETS.lip) },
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
          plane: { part: null, offset: { z: l.z.doorEnd }, turn: { x: 90 } },
          behind: true,
        },
      },
    },
  };
}
