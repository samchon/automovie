import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { UP } from "../world-axes/UP";
import { CAR_WHEEL_SPINS } from "./CAR_WHEEL_SPINS";
import { CAR_WHEEL_SUSPENSIONS } from "./CAR_WHEEL_SUSPENSIONS";
import type { ICarWheelStation } from "./ICarWheelStation";

/** The rest geometry that a road-wheel site reads, independent of travel and coupling. */
export function carWheelSite(
  station: ICarWheelStation,
  centre: IAutoMovieVector3,
  id: AutoMovieArchetypeCar.Affordance,
): IAutoMovieAffordance<AutoMovieArchetypeCar.Affordance> {
  if (id === CAR_WHEEL_SUSPENSIONS[station.name])
    return {
      id,
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(centre, AutoMovieCoreVector3.create(0, 0, 1), UP),
      extent: null,
    };
  if (id === station.steer)
    return {
      id,
      kind: "wheel",
      frame: AutoMovieArchetypeFrame.facing(centre, UP, AutoMovieCoreVector3.create(0, 0, 1)),
      extent: null,
    };
  if (id !== CAR_WHEEL_SPINS[station.name])
    throw new Error(`Unknown contact "${id}" at ${station.name}`);
  return {
    id,
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      centre,
      AutoMovieCoreVector3.create(1, 0, 0),
      UP,
    ),
    extent: null,
  };
}
