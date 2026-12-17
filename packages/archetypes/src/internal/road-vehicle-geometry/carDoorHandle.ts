import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import type { ICarDoorStation } from "./ICarDoorStation";

/** The outside grip and its rod share one centre in car space. */
export function carDoorHandle(
  role: ICarDoorStation["role"],
  sign: number,
  x: number,
  belt: number,
  end: number,
): IAutoMovieAffordance<AutoMovieArchetypeCar.Affordance> {
  return {
    id: `${role}DoorHandle`,
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(
        x + sign * 0.03,
        belt - CAR_RECIPE_HANDLE.drop,
        end + CAR_RECIPE_HANDLE.aft,
      ),
      AutoMovieCoreVector3.create(sign, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "hook",
    aperture: 0.02,
    length: CAR_RECIPE_HANDLE.length,
    rides: `${role}Door`,
  };
}
