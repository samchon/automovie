import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { CAR_READINGS } from "./CAR_READINGS";
import type { CarDimension } from "./CarDimension";

/**
 * What every body and its cabin take where nobody states a size, metres and
 * degrees. The wheels' inset and clearance, the floor, the bonnet's leading
 * edge 0.75 m above the ground, the bumper's top and the travels of the
 * cockpit's controls are estimated. The constants name the rest.
 */
export const CAR_BODY_REFERENCE = {
  wheelInset: 0.02,
  wheelClearance: 0.04,
  floorHeight: 0.3,
  bonnetDrop: difference<never>(sum<never>(CAR_READINGS.rocker, CAR_READINGS.belt), 0.75),
  bumperTop: 0.5,
  windowHeight: CAR_READINGS.window,
  doorAxle: CAR_READINGS.doorAxle,
  footwell: difference<never>(sum<never>(CAR_READINGS.doorSpan, CAR_READINGS.doorLead), CAR_READINGS.pillarSeat),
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
} as const satisfies Readonly<Partial<Record<CarDimension, number | IAutoMovieModelDeclaration.IArithmetic<never>>>>;
