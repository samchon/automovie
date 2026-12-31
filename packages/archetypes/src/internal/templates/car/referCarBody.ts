import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { CAR_BODY_REFERENCE } from "./CAR_BODY_REFERENCE";
import { CAR_READINGS } from "./CAR_READINGS";
import type { CarDimension } from "./CarDimension";
import type { ICarTraits } from "./ICarTraits";

/** Default body and cabin dimensions for the car's traits. */
export function referCarBody(
  { rows, rear, parted, sliding }: ICarTraits,
): Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>> {
  const { floorHeight, ...shared } = CAR_BODY_REFERENCE;
  return {
    ...shared,
    ...(sliding ? {} : { floorHeight }),
    ...(rear === "bed" ? {} : { beltHeight: AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.rocker, CAR_READINGS.belt]) }),
    ...(rows === 2 || !parted ? { frontDoor: CAR_READINGS.doorSpan } : {}),
    ...(parted ? {} : { pillarSeat: CAR_READINGS.pillarSeat }),
    ...(rows === 1
      ? {}
      : parted
        ? {
            rowPitch: AutoMovieArchetypeMeasure.sum<never>([
              AutoMovieArchetypeMeasure.difference<never>(
                AutoMovieArchetypeMeasure.difference<never>(CAR_READINGS.rearDoor, CAR_READINGS.rearSeat),
                CAR_READINGS.doorSpan,
              ),
              CAR_READINGS.pillarSeat,
            ]),
          }
        : { rearSeatPillar: CAR_READINGS.rearSeat }),
  };
}
