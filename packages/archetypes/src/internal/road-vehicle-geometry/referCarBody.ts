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
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { CarDimension } from "./CarDimension";
import type { ICarTraits } from "./ICarTraits";

type Row = Readonly<Partial<Record<CarDimension, number>>>;

/**
 * The sizes of a body and its cabin where neither its author nor its class states any:
 * one measured sedan, the package standards and authored values, as each constant names.
 * An author who has measured the car states its own.
 */
export function referCarBody({ rows, rear, parted, sliding }: ICarTraits): Row {
  return {
    ...SHARED,
    ...(sliding ? {} : { floorHeight: CAR_RECIPE_FLOOR }),
    ...(rear === "bed" ? {} : { beltHeight: CAR_RECIPE_ROCKER + CAR_RECIPE_BELT }),
    ...(rows === 2 || !parted ? { frontDoor: CAR_RECIPE_DOOR_SPAN } : {}),
    ...(parted ? {} : { pillarSeat: CAR_RECIPE_PILLAR_SGRP }),
    ...(rows === 1
      ? {}
      : parted
        ? { rowPitch: CAR_RECIPE_ROW_PITCH }
        : { rearSeatPillar: CAR_RECIPE_REAR_SGRP }),
  };
}

/**
 * What every body takes. The wheels' inset and clearance and the travels of the
 * cockpit's controls are authored.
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
