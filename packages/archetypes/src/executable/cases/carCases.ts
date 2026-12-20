import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeCase } from "./IArchetypeCase";

/** A sedan's driver seat at both Class A seat heights of its package. */
function sedan(
  model: "corolla" | "camry",
  seatHeight: number,
): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`car-sedan-${model}`]: {
      create: () => AutoMovieArchetypeCar.create({ location: { file: "src/executable/cases/carCases.ts", line: 12, column: 21 },  ...CAR_INPUTS.sedan, kind: "sedan", model, seatHeight }, 7),
      promises: [
        {
          name: "the driver's seat stands on its cushion's top",
          read: {
            type: "distance",
            from: { parts: ["cushion-driver"], align: { y: "max" } },
            to: { site: "driverSeat" },
            along: "y",
          },
          equals: 0,
        },
        {
          name: "the driver's seat stands on its cushion's front edge",
          read: {
            type: "distance",
            from: { parts: ["cushion-driver"], align: { z: "max" } },
            to: { site: "driverSeat" },
            along: "z",
          },
          equals: 0,
        },
      ],
    },
  };
}

/**
 * The commercial seating packages keep each backrest clear of the partition
 * behind it at full recline.
 */
export const carCases: Readonly<Record<string, IArchetypeCase>> = {
  ...sedan("corolla", 0.127),
  ...sedan("camry", 0.405),
  "car-van-transit-l1": {
    create: () =>
      AutoMovieArchetypeCar.create({ location: { file: "src/executable/cases/carCases.ts", line: 48, column: 7 },
        ...CAR_INPUTS.van,
        kind: "van",
        model: "transitL1",
        drive: "left",
        recline: 30,
      }, 7),
    state: { driverSeatBack: 30, passengerSeatBack: 30 },
    promises: [
      {
        name: "the driver's backrest clears the bulkhead at full recline",
        read: { type: "gap", from: ["backrest-driver"], to: ["bulkhead"] },
        least: 1e-9,
      },
      {
        name: "the passenger's backrest clears the bulkhead at full recline",
        read: { type: "gap", from: ["backrest-passenger"], to: ["bulkhead"] },
        least: 1e-9,
      },
    ],
  },
  "car-pickup-ranger-4x2": {
    create: () =>
      AutoMovieArchetypeCar.create({ location: { file: "src/executable/cases/carCases.ts", line: 71, column: 7 },
        ...CAR_INPUTS.pickup,
        kind: "pickup",
        model: "ranger4x2",
        drive: "right",
        recline: 30,
      }, 7),
    state: { rearSeatBack: 30 },
    promises: [
      {
        name: "the rear backrest clears the cab's back at full recline",
        read: { type: "gap", from: ["backrest-rear"], to: ["cab-back"] },
        least: 1e-9,
      },
    ],
  },
};
