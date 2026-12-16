import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_DIMENSIONS } from "./CAR_RECIPE_DIMENSIONS";

/**
 * Exclude only travels and couplings that leave every rest solid unchanged.
 * At zero recline the back loses its hinge but retains its placement and mass.
 */
export const CAR_MASS_DIMENSIONS: readonly AutoMovieArchetypeCar.Dimension[] =
  CAR_RECIPE_DIMENSIONS.filter((axis) =>
    axis !== "doorSwing" && axis !== "recline" && axis !== "pedalTravel" &&
    axis !== "bonnetSwing" && axis !== "bootSwing" && axis !== "bumpTravel" &&
    axis !== "droopTravel" && axis !== "steeringRatio" && axis !== "lockTurns",
  );
