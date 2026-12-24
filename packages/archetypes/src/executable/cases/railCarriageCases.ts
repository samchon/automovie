import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "../../models/vehicles/rail/AutoMovieArchetypeRailPlatform";
import type { IArchetypeCase } from "./IArchetypeCase";
import { travelPromise } from "./internal/travelPromise";
import { travelEndState } from "./internal/travelEndState";

const FILE = "src/executable/cases/railCarriageCases.ts";

/** A shorter and narrower car with a low floor and two rows a bay. */
const tram = (): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeRailCarriage.create({
    location: { file: FILE, line: 11, column: 3 },
    sizes: "specimen",
    seatHeight: 0.4,
    build: {
      length: 15,
      width: 2.65,
      height: 3.4,
      floor: 0.9,
      ceiling: 2.15,
      door: {
        ...AutoMovieArchetypeRailCarriage.BUILD.door,
        pitch: 4.6,
        leaf: 0.6,
      },
      seat: {
        ...AutoMovieArchetypeRailCarriage.BUILD.seat,
        width: 0.45,
        rows: 2,
        pitch: 0.75,
      },
      truck: {
        ...AutoMovieArchetypeRailCarriage.BUILD.truck,
        apart: 8,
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
    },
  });

/** A carriage whose passenger sits at the authored height above the aisle. */
export const railCarriageCases: Readonly<Record<string, IArchetypeCase>> = {
  "rail-carriage-seat-height": {
    create: () =>
      AutoMovieArchetypeRailCarriage.create(
        { location: { file: FILE, line: 51, column: 7 }, seatHeight: 0.44 },
        31,
      ),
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
      AutoMovieArchetypeRailCarriage.create({
        location: { file: FILE, line: 71, column: 7 },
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
          from: { parts: ["truck-1"], align: { y: "max" } },
          to: { parts: ["cabin-floor"], align: { y: "min" } },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "rail-carriage-of-an-author": {
    create: tram,
    promises: [
      {
        name: "it is 15 m over its couplers",
        read: {
          type: "extent",
          parts: ["coupler--1", "coupler-1"],
          along: "z",
        },
        equals: 15,
        within: 1e-9,
      },
      {
        name: "it is 2.65 m wide",
        read: { type: "extent", parts: ["roof"], along: "x" },
        equals: 2.65,
        within: 1e-9,
      },
      {
        name: "its roof is 3.4 m above the rail",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["roof"], align: { y: "max" } },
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
          to: { parts: ["wheel-1-1-1"] },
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
  "rail-platform-of-an-author": {
    create: () =>
      AutoMovieArchetypeRailPlatform.create({
        location: { file: FILE, line: 156, column: 7 },
        build: {
          vehicleWidth: 2.65,
          gap: 0.05,
          height: 0.9,
          length: 30,
          depth: 4,
          strip: 0.6,
        },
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
      AutoMovieArchetypeRailCarriage.create({
        location: { file: FILE, line: 207, column: 7 },
        sizes: "specimen",
      }),
    faults: "The specimen has a seatHeight.",
  },
};
