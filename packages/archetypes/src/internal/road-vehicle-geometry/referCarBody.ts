import { CAR_BODY_REFERENCE } from "./CAR_BODY_REFERENCE";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import type { CarDimension } from "./CarDimension";
import type { ICarTraits } from "./ICarTraits";

/**
 * The sizes of a body and its cabin where neither its author nor its class states any:
 * one measured sedan, the package standards and authored values, as each constant names.
 * An author who has measured the car states its own.
 */
export function referCarBody({ rows, rear, parted, sliding }: ICarTraits): Readonly<Partial<Record<CarDimension, number>>> {
  const { floorHeight, ...shared } = CAR_BODY_REFERENCE;
  return {
    ...shared,
    ...(sliding ? {} : { floorHeight }),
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
