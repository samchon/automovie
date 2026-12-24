import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { ICarClass } from "./ICarClass";

/**
 * What each class of car stands for: its body, and the sizes that a class has beside the
 * reference of its parts. The wheelhouses' depths are authored, the front ones wide enough
 * for a tyre at full lock, as are a hatchback's doors, the cut of the rear doors and the
 * way a rear window goes down before it meets the wheel arch.
 */
export const CAR_CLASSES: Readonly<Record<AutoMovieArchetypeCar.Kind, ICarClass>> = {
  sedan: {
    body: { rows: 2, rear: "lid" },
    sizes: {
      tyreWidth: 0.205,
      frontWheelhouse: 0.42,
      rearWheelhouse: 0.27,
      // What the measured Accord's 2835 mm wheelbase leaves of its doors.
      rearDoorAxle: 2.835 - CAR_RECIPE_DOOR_AXLE - CAR_RECIPE_REAR_DOOR,
      rearDoorCut: 45,
      rearWindowTravel: 0.1,
    },
  },
  hatchback: {
    body: { rows: 2, rear: "hatch" },
    sizes: {
      frontWheelhouse: 0.44,
      rearWheelhouse: 0.3,
      frontDoor: 1.1,
      rearDoorAxle: 0.1,
      rearDoorCut: 45,
      rearWindowTravel: 0.06,
    },
  },
  van: {
    body: { rows: 1, rear: "room", slidingDoor: true },
    sizes: { frontWheelhouse: 0.44 },
  },
  pickup: {
    body: { rows: 2, rear: "bed" },
    sizes: {
      frontWheelhouse: 0.5,
      rearDoorCut: 15,
      rearWindowTravel: CAR_RECIPE_WINDOW,
    },
  },
};
