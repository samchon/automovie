import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";

/** Longitudinal spacing between seating references in the two-row cabin. */
export const CAR_RECIPE_ROW_PITCH: number =
  CAR_RECIPE_REAR_DOOR -
  CAR_RECIPE_REAR_SGRP -
  CAR_RECIPE_DOOR_SPAN +
  CAR_RECIPE_PILLAR_SGRP;
