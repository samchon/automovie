import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_BODY_BUMPER } from "./CAR_BODY_BUMPER";
import { CAR_BODY_LEADING } from "./CAR_BODY_LEADING";
import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_DOOR_LEAD } from "./CAR_RECIPE_DOOR_LEAD";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_FLOOR } from "./CAR_RECIPE_FLOOR";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";
import { CAR_RECIPE_OCCUPANT } from "./CAR_RECIPE_OCCUPANT";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";

type Row = Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;

/**
 * What every class takes where its author states nothing. The wheels' inset and
 * clearance and the travels of the cockpit's controls are authored.
 */
const SHARED = {
  wheelInset: 0.02,
  wheelClearance: 0.04,
  bonnetDrop: CAR_RECIPE_ROCKER + CAR_RECIPE_BELT - CAR_BODY_LEADING,
  bumperTop: CAR_BODY_BUMPER,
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
} as const satisfies Row;

/** The cabin of the two passenger cars. */
const CABIN = {
  ...SHARED,
  floorHeight: CAR_RECIPE_FLOOR,
  beltHeight: CAR_RECIPE_ROCKER + CAR_RECIPE_BELT,
  rearDoorCut: 45,
  pillarSeat: CAR_RECIPE_PILLAR_SGRP,
  rearSeatPillar: CAR_RECIPE_REAR_SGRP,
} as const satisfies Row;

/**
 * The sizes of each class's body and cabin where its author states none: one
 * measured sedan, the package standards and authored values, as each constant
 * names. The wheelhouses' depths are authored, the front ones wide enough for a
 * tyre at full lock, as are a hatchback's doors and the way a rear window goes
 * down before it meets the wheel arch. An author who has measured the car
 * states its own.
 */
export const CAR_BODY_REFERENCE: Readonly<Record<AutoMovieArchetypeCar.Kind, Row>> = {
  sedan: {
    ...CABIN,
    tyreWidth: 0.205,
    frontWheelhouse: 0.42,
    rearWheelhouse: 0.27,
    frontDoor: CAR_RECIPE_DOOR_SPAN,
    // What the measured Accord's 2835 mm wheelbase leaves of its doors.
    rearDoorAxle: 2.835 - CAR_RECIPE_DOOR_AXLE - CAR_RECIPE_REAR_DOOR,
    rearWindowTravel: 0.1,
  },
  hatchback: {
    ...CABIN,
    frontWheelhouse: 0.44,
    rearWheelhouse: 0.3,
    frontDoor: 1.1,
    rearDoorAxle: 0.1,
    rearWindowTravel: 0.06,
  },
  van: {
    ...SHARED,
    frontWheelhouse: 0.44,
    beltHeight: CAR_RECIPE_ROCKER + CAR_RECIPE_BELT,
  },
  pickup: {
    ...SHARED,
    frontWheelhouse: 0.5,
    floorHeight: CAR_RECIPE_FLOOR,
    frontDoor: CAR_RECIPE_DOOR_SPAN,
    rearDoorCut: 15,
    rearWindowTravel: CAR_RECIPE_WINDOW,
    rowPitch: CAR_RECIPE_ROW_PITCH,
  },
};
