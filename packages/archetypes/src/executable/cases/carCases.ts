import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";
import type { IArchetypeCase } from "./IArchetypeCase";
import { pairedPartCases } from "./internal/pairedPartCases";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

/** A sedan's driver seat at both Class A seat heights of its package. */
function sedan(
  model: "corolla" | "camry",
  seatHeight: number,
): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`car-sedan-${model}`]: {
      create: () => asPartCase("case", AutoMovieArchetypeCar.part({ ...CAR_INPUTS.sedan, kind: "sedan", model, seatHeight }), { seed: 7 }),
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

/** A van whose sliding door stands somewhere on its way back. */
function slidingDoor(
  name: string,
  state: NonNullable<IArchetypeCase.IBase["state"]>,
): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`car-van-sliding-door-${name}`]: {
      create: () => asPartCase("case", AutoMovieArchetypeCar.part({ ...CAR_INPUTS.van, kind: "van", drive: "left" }), { seed: 7 }),
      state,
      promises: [
        {
          name: "the leaf stands off the wall that it slides along",
          read: { type: "gap", from: ["door-sliding"], to: ["side-kerb-rear"] },
          least: 0.005 - 1e-9,
        },
        {
          name: "the arm runs free in its groove",
          read: { type: "gap", from: ["sliding-arm"], to: ["side-kerb-rear"] },
          least: 0.005 - 1e-9,
        },
        {
          name: "a finger has 25 mm behind the handle that has come with the leaf",
          read: { type: "gap", from: ["door-handle-sliding"], to: ["door-sliding"] },
          equals: 0.025,
        },
        {
          name: "the handle runs from end to end of its pocket",
          read: { type: "gap", from: ["door-handle-sliding"], to: ["door-skin-sliding"] },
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
  ...pairedPartCases("car-part-cockpit", () => AutoMovieArchetypeCar.part({
    kind: "sedan",
    cockpit: { transmission: "manual", start: "button", parkingBrake: "lever" },
  }), {
    promises: [
      {
        name: "the release stands 2 mm above its buckle until pressed",
        read: {
          type: "distance",
          from: { site: "driverSeatbeltBuckle" },
          to: { site: "driverSeatbeltRelease" },
          along: "y",
        },
        equals: 0.002,
      },
    ],
  }),
  ...sedan("corolla", 0.127),
  ...sedan("camry", 0.405),
  "car-van-transit-l1": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeCar.part({
        ...CAR_INPUTS.van,
        kind: "van",
        model: "transitL1",
        drive: "left",
        recline: 30,
      }), { seed: 7 }),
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
  // The leaf is 55 mm thick and comes out by 60 mm before it runs back along the wall.
  ...slidingDoor("off-its-seal", { slidingDoor: AutoMovieArchetypeCar.BUILD.sliding.release }),
  ...slidingDoor("open", travelEndState("slidingDoor")),
  "car-pickup-ranger-4x2": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeCar.part({
        ...CAR_INPUTS.pickup,
        kind: "pickup",
        model: "ranger4x2",
        drive: "right",
        recline: 30,
      }), { seed: 7 }),
    state: { rearSeatBack: 30 },
    promises: [
      {
        name: "the rear backrest clears the cab's back at full recline",
        read: { type: "gap", from: ["backrest-rear"], to: ["cab-back"] },
        least: 1e-9,
      },
      {
        name: "three adults of 0.43 m sit side by side on the rear bench",
        read: { type: "extent", parts: ["cushion-rear"], along: "x" },
        least: 3 * 0.43,
      },
    ],
  },
};
