import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Clearances of the running gear and doorway, and of the seat when the car supplies it. */
export function coasterCarRoom(
  build: AutoMovieArchetypeCoasterCar.ICarBuild,
  stockSeat: boolean,
): Pick<IAutoMovieModelDraw<AutoMovieArchetypeCoasterCar.CarDimension>, "constraints" | "limits"> {
  const wheels = {
    terms: { floorHeight: 1, wheelDiameter: -1 },
    minimum: sum<never>(build.floor, build.wheelRoom.above),
    reason: "The wheels turn under the floor.",
  };
  const boarding = {
    terms: { length: 0.5, boardingDepth: -0.5 },
    minimum: sum<never>(build.front, build.boardingAhead),
    reason: "The way in ends behind the car's front.",
  };
  if (!stockSeat) return { constraints: [wheels, boarding] };
  return {
    constraints: [
      wheels,
      {
        terms: { width: 0.5, seatWidth: -0.5, seatAside: -1 },
        minimum: build.panel,
        reason: "The seat stands inside the far side's panel.",
      },
      {
        terms: { width: 0.5, seatWidth: -0.5, seatAside: 1 },
        minimum: build.threshold,
        reason: "A foot steps in between the seat and the threshold's edge.",
      },
      boarding,
      {
        terms: { length: 0.5, seatDepth: -0.5 },
        minimum: sum<never>(build.seatBehind, scaled<never>(0.5, build.back)),
        reason: "The seat's back stands on the floor's length.",
      },
    ],
    limits: {
      seatAside: {
        required: true,
        minimum: null,
        maximum: null,
        unit: "m",
        source: "The seat stands on either side of the car's middle.",
      },
    },
  };
}
