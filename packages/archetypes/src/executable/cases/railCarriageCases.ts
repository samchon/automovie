import { AutoMovieArchetypeRailCarriage } from "../../templates/vehicles/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "../../templates/vehicles/AutoMovieArchetypeRailPlatform";
import type { IArchetypeCase } from "./IArchetypeCase";
import { asPartCase } from "./internal/asPartCase";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

/** A shorter and narrower car with a low floor and two rows a bay. */
const tram = (
  build: Partial<AutoMovieArchetypeRailCarriage.IBuild> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeRailCarriage.part({
    sizes: "specimen",
    seatHeight: 0.4,
    build: {
      length: 15,
      width: 2.65,
      height: 3.4,
      floor: 0.9,
      ceiling: 2.15,
      doorways: {
        platform: [
          { id: "rearDoor", station: -4.6 },
          { id: "door", station: 0 },
          { id: "frontDoor", station: 4.6 },
        ],
        far: [
          { id: "farDoor0", station: -4.6 },
          { id: "farDoor1", station: 0 },
          { id: "farDoor2", station: 4.6 },
        ],
      },
      door: {
        ...AutoMovieArchetypeRailCarriage.BUILD.door,
        leaf: 0.6,
      },
      seat: {
        ...AutoMovieArchetypeRailCarriage.BUILD.seat,
        width: 0.45,
        pitch: 0.75,
      },
      rows: [
        { station: -3.29, count: 2 },
        { station: 1.31, count: 2 },
      ],
      trucks: [
        { id: "rearTruck", station: -4 },
        { id: "frontTruck", station: 4 },
      ],
      truck: {
        ...AutoMovieArchetypeRailCarriage.BUILD.truck,
        wheelbase: 1.8,
        wheel: 0.33,
        foot: 0.42,
        height: 0.15,
        length: 2.1,
      },
      coupler: {
        ...AutoMovieArchetypeRailCarriage.BUILD.coupler,
        length: 0.3,
      },
      mass: 16_000,
      ...build,
    },
  });

/** A carriage whose passenger sits at the authored height above the aisle. */
export const railCarriageCases: Readonly<Record<string, IArchetypeCase>> = {
  "rail-carriage-seat-height": {
    create: () =>
      asPartCase("railCarriage", AutoMovieArchetypeRailCarriage.part({ seatHeight: 0.44 }), { seed: 31 }),
    promises: [
      {
        name: "the seat stands at the authored height above the aisle",
        read: {
          type: "distance",
          from: { site: "aisle" },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.44,
        within: 1e-12,
      },
    ],
  },
  "rail-carriage-turned-trucks": {
    create: () =>
      AutoMovieArchetypeRailCarriage.part({
        seatHeight: 0.44,
      }),
    state: travelEndState({ frontTruck: "travel", rearTruck: "reverse" }),
    promises: [
      travelPromise("frontTruck", "travel"),
      travelPromise("rearTruck", "reverse"),
      {
        name: "the turned truck stays below the floor",
        read: {
          type: "distance",
          from: { parts: ["frontTruck-frame"], align: { y: "max" } },
          to: { parts: ["body-floor"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "rail-carriage-of-an-author": {
    create: () => tram(),
    promises: [
      {
        name: "it is 15 m over its couplers",
        read: {
          type: "extent",
          parts: ["body-rearCoupler", "body-frontCoupler"],
          along: "z",
        },
        equals: 15,
        within: 1e-9,
      },
      {
        name: "it is 2.65 m wide",
        read: { type: "extent", parts: ["body-roof"], along: "x" },
        equals: 2.65,
        within: 1e-9,
      },
      {
        name: "its roof is 3.4 m above the rail",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body-roof"], align: { y: "max" } },
          along: "y",
        },
        equals: 3.4,
        within: 1e-9,
      },
      {
        name: "its wheels turn a wheel's radius above the rail",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["frontTruckFrontAxle-wheelLeft"] },
          along: "y",
        },
        equals: 0.33,
        within: 1e-9,
      },
      {
        name: "its doorway is 1.2 m wide",
        read: { type: "size", site: "doorway", of: "width" },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "its seat is 0.4 m above the floor",
        read: {
          type: "distance",
          from: { site: "aisle" },
          to: { site: "seat" },
          along: "y",
        },
        equals: 0.4,
        within: 1e-9,
      },
      {
        name: "it weighs 16 t",
        read: { type: "mass" },
        equals: 16_000,
        within: 1e-6,
      },
    ],
  },
  "rail-carriage-of-six-axles": {
    create: () =>
      tram({
        doorways: {
          platform: [
            { id: "rearDoor", station: -3 },
            { id: "frontDoor", station: 3 },
          ],
          far: [],
        },
        rows: [{ station: -1.5, count: 3, side: "far" }],
        trucks: [
          { id: "rearTruck", station: -5 },
          { id: "truck1", station: 0 },
          { id: "frontTruck", station: 5 },
        ],
      }),
    state: { frontDoor: 0.6 },
    promises: [
      {
        name: "its axles lie from the rear truck's to the front truck's",
        read: {
          type: "distance",
          from: { parts: ["rearTruckRearAxle-axle"] },
          to: { parts: ["frontTruckFrontAxle-axle"] },
          along: "z",
        },
        equals: 11.8,
        within: 1e-9,
      },
      {
        name: "its third truck stands under its middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["truck1-frame"] },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the open door leaves the whole doorway",
        read: { type: "gap", from: ["frontDoor-lower"], to: ["frontDoorFollower-lower"] },
        equals: 1.2,
        within: 1e-9,
      },
      {
        name: "the side without doorways is one wall",
        read: { type: "extent", parts: ["body-farSill0"], along: "z" },
        equals: 14.4,
        within: 1e-9,
      },
      {
        name: "its principal doorway is the platform side's second",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "doorway" },
          along: "z",
        },
        equals: 3,
        within: 1e-9,
      },
    ],
  },
  "rail-carriage-on-two-trucks-of-three-axles": {
    create: () =>
      tram({
        trucks: [
          { id: "rearTruck", station: -4, axles: [-0.9, 0, 0.9] },
          { id: "frontTruck", station: 4, axles: [-0.8, 0.1, 0.9] },
        ],
      }),
    promises: [
      {
        name: "its middle axle lies at its stated place",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["frontTruckMiddleAxle1-axle"] },
          along: "z",
        },
        equals: 4.1,
        within: 1e-9,
      },
      {
        name: "the wheels of neighbouring axles do not meet",
        read: { type: "gap", from: ["frontTruckMiddleAxle1-wheelLeft"], to: ["frontTruckFrontAxle-wheelLeft"] },
        equals: 0.14,
        within: 1e-6,
      },
    ],
  },
  "rail-carriage-of-crossed-axles": {
    create: () =>
      tram({
        trucks: [
          { id: "rearTruck", station: -4 },
          { id: "frontTruck", station: 4, axles: [-0.5, 0, 0.5] },
        ],
      }),
    faults: "frontTruckMiddleAxle1-wheelLeft",
  },
  "rail-carriage-of-crossed-doors": {
    create: () =>
      tram({
        doorways: {
          platform: [
            { id: "door", station: 0 },
            { id: "frontDoor", station: 1.5 },
          ],
          far: [],
        },
      }),
    faults: "frontDoorFollower",
  },
  "rail-platform-of-an-author": {
    create: () =>
      AutoMovieArchetypeRailPlatform.part({
        vehicleWidth: 2.65,
        gap: 0.05,
        height: 0.9,
        length: 30,
        depth: 4,
        strip: 0.6,
      }),
    promises: [
      {
        name: "its edge stands 50 mm off the vehicle's side",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "platformEdge" },
          along: "x",
        },
        equals: 1.375,
        within: 1e-9,
      },
      {
        name: "its top is 0.9 m above the rail",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "platform" },
          along: "y",
        },
        equals: 0.9,
        within: 1e-9,
      },
      {
        name: "strip and deck are 4 m deep",
        read: {
          type: "extent",
          parts: ["platform-edge-strip", "platform-deck"],
          along: "x",
        },
        equals: 4,
        within: 1e-9,
      },
    ],
  },
  "rail-carriage-specimen-without-a-seat-height": {
    create: () =>
      AutoMovieArchetypeRailCarriage.part({
        sizes: "specimen",
      }),
    faults: "The specimen has a seatHeight.",
  },
  "rail-platform-zero-length-faulty": {
    create: () =>
      AutoMovieArchetypeRailPlatform.part({
        length: 0,
      }),
    faults: true,
  },
};
