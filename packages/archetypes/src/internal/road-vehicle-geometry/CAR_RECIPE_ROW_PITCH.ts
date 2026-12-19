import { combine } from "../model-laws/combine";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";

/** Longitudinal spacing between seating references in the two-row cabin. */
export const CAR_RECIPE_ROW_PITCH: number = combine(
  [1, CAR_RECIPE_REAR_DOOR],
  [-1, CAR_RECIPE_REAR_SGRP],
  [-1, CAR_RECIPE_DOOR_SPAN],
  [1, CAR_RECIPE_PILLAR_SGRP],
);
