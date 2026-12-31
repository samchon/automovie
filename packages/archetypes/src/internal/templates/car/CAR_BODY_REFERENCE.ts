import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { CAR_READINGS } from "./CAR_READINGS";
import type { CarDimension } from "./CarDimension";

export const CAR_BODY_REFERENCE = {
  wheelInset: 0.02,
  wheelClearance: 0.04,
  floorHeight: 0.3,
  bonnetDrop: AutoMovieArchetypeMeasure.difference<never>(
    AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.rocker, CAR_READINGS.belt]),
    0.75,
  ),
  bumperTop: 0.5,
  windowHeight: CAR_READINGS.window,
  doorAxle: CAR_READINGS.doorAxle,
  footwell: AutoMovieArchetypeMeasure.difference<never>(
    AutoMovieArchetypeMeasure.sum<never>([CAR_READINGS.doorSpan, CAR_READINGS.doorLead]),
    CAR_READINGS.pillarSeat,
  ),
  occupantOffset: CAR_READINGS.occupant,
  footOffset: CAR_READINGS.foot,
  footLength: CAR_READINGS.ball,
  steeringAft: CAR_READINGS.wheelAft,
  steeringHeight: CAR_READINGS.wheelHeight,
  latchPull: 0.02,
  hornPress: 0.005,
  buttonPress: 0.003,
  gearSwing: 15,
  parkingSwing: 30,
} as const satisfies Readonly<Partial<Record<CarDimension, number | ReturnType<typeof AutoMovieArchetypeMeasure.difference<never>>>>>;
