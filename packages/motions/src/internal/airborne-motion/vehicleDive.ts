import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanVehicleHit,
} from "@automovie/interface";
import { planVehicleDive } from "../../reaction/internal/planVehicleDive";

/*
 * Dive clear of a moving car. It cancels no other action and leaves no
 * channel to overlays.
 */
export const vehicleDive: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanVehicleHit.IDive> =
  {
    name: "vehicleDive",
    interrupts: {},
    yields: [],
    plan: planVehicleDive,
  };
