import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { CAR_READINGS } from "./CAR_READINGS";
import type { CarKind } from "./CarKind";
import type { ICarClass } from "./ICarClass";

export const CAR_CLASSES: Readonly<Record<CarKind, ICarClass>> = {
  sedan: {
    body: { rows: 2, rear: "lid" },
    sizes: {
      tyreWidth: 0.205,
      frontWheelhouse: 0.42,
      rearWheelhouse: 0.27,
      rearDoorAxle: AutoMovieArchetypeMeasure.difference<never>(
        AutoMovieArchetypeMeasure.difference<never>(2.835, CAR_READINGS.doorAxle),
        CAR_READINGS.rearDoor,
      ),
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
      rearWindowTravel: CAR_READINGS.window,
    },
  },
};
