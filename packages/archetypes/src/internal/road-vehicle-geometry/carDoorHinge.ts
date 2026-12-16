import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_DOOR_PARTS } from "./CAR_DOOR_PARTS";
import type { ICarDoorStation } from "./ICarDoorStation";

/** Bind both rigid parts to the front edge, with outward travel in degrees. */
export function carDoorHinge(
  role: ICarDoorStation["role"],
  sign: number,
  x: number,
  y: number,
  hinge: number,
  travel: number,
): IAutoMovieAffordance<AutoMovieArchetypeCar.Affordance> {
  const suffix: string = CAR_DOOR_PARTS[role];
  return {
    id: `${role}Door`,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(x, y, hinge),
      AutoMovieCoreVector3.create(0, -sign, 0),
      AutoMovieCoreVector3.create(0, 0, -1),
    ),
    extent: null,
    travel,
    parts: [`door-${suffix}`, `door-handle-${suffix}`],
  };
}
