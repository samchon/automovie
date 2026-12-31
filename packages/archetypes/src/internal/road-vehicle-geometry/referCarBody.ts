import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { CAR_BODY_REFERENCE } from "./CAR_BODY_REFERENCE";
import { CAR_READINGS } from "./CAR_READINGS";
import type { CarDimension } from "./CarDimension";
import type { ICarTraits } from "./ICarTraits";

/**
 * The sizes of a body and its cabin where neither its author nor its class
 * states any: one measured sedan, the package standards and estimated values,
 * as each constant names. An author who has measured the car states its own.
 */
export function referCarBody(
  { rows, rear, parted, sliding }: ICarTraits,
): Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>> {
  const { floorHeight, ...shared } = CAR_BODY_REFERENCE;
  return {
    ...shared,
    ...(sliding ? {} : { floorHeight }),
    ...(rear === "bed" ? {} : { beltHeight: sum<never>(CAR_READINGS.rocker, CAR_READINGS.belt) }),
    ...(rows === 2 || !parted ? { frontDoor: CAR_READINGS.doorSpan } : {}),
    ...(parted ? {} : { pillarSeat: CAR_READINGS.pillarSeat }),
    ...(rows === 1
      ? {}
      : parted
        ? {
            // From one row's seating reference to the other's.
            rowPitch: sum<never>(
              difference<never>(
                difference<never>(CAR_READINGS.rearDoor, CAR_READINGS.rearSeat),
                CAR_READINGS.doorSpan,
              ),
              CAR_READINGS.pillarSeat,
            ),
          }
        : { rearSeatPillar: CAR_READINGS.rearSeat }),
  };
}
