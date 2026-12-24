import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_DOOR_LEAD } from "./CAR_RECIPE_DOOR_LEAD";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";
import { CAR_RECIPE_OCCUPANT } from "./CAR_RECIPE_OCCUPANT";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { CarDimension } from "./CarDimension";

/**
 * What every body and its cabin take where nobody states a size, metres and degrees. The wheels'
 * inset and clearance, the floor, the bonnet's leading edge 0.75 m above the ground, the bumper's
 * top and the travels of the cockpit's controls are authored. The constants name the rest.
 */
export const CAR_BODY_REFERENCE = {
  wheelInset: 0.02,
  wheelClearance: 0.04,
  floorHeight: 0.3,
  bonnetDrop: CAR_RECIPE_ROCKER + CAR_RECIPE_BELT - 0.75,
  bumperTop: 0.5,
  windowHeight: CAR_RECIPE_WINDOW,
  doorAxle: CAR_RECIPE_DOOR_AXLE,
  footwell: CAR_RECIPE_DOOR_SPAN + CAR_RECIPE_DOOR_LEAD - CAR_RECIPE_PILLAR_SGRP,
  occupantOffset: CAR_RECIPE_OCCUPANT,
  footOffset: CAR_RECIPE_FOOT,
  footLength: CAR_RECIPE_BALL,
  steeringAft: CAR_RECIPE_WHEEL_AFT,
  steeringHeight: CAR_RECIPE_WHEEL_HEIGHT,
  latchPull: 0.02,
  hornPress: 0.005,
  buttonPress: 0.003,
  gearSwing: 15,
  parkingSwing: 30,
} as const satisfies Readonly<Partial<Record<CarDimension, number>>>;
