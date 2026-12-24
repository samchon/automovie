import { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeCableCar.REFERENCE;
const cableCar = (
  changes: Partial<Record<AutoMovieArchetypeCableCar.Dimension, number>> = {},
) =>
  AutoMovieArchetypeCableCar.create({
    location: { file: "src/executable/cases/cableCarCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a passenger needs of the cable car. */
export const cableCarCases: Readonly<Record<string, IArchetypeCase>> = {
  "cable-car-rest": {
    create: () => cableCar(),
    promises: [
      MASS_PROMISE,
      facingPromise("floor", "y", 0),
      spanPromise("z", "cabinLength", ["roof"]),
      {
        name: "the cabin hangs its hanger under the cable",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["roof"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "hangerLength" }, times: -1 },
      },
      {
        name: "the cabin is its height tall",
        read: {
          type: "distance",
          from: { parts: ["deck"], align: { y: "min" } },
          to: { parts: ["roof"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "cabinHeight" } },
      },
      {
        name: "the closed leaves meet",
        read: {
          type: "distance",
          from: { parts: ["rearLeaf"], align: { z: "max" } },
          to: { parts: ["frontLeaf"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the benches face each other across the floor",
        read: {
          type: "distance",
          from: { site: "rearSeat" },
          to: { site: "frontSeat" },
          along: "z",
        },
        equals: { read: { type: "size", site: "floor", of: "depth" } },
      },
    ],
  },
  "cable-car-open": {
    create: () => cableCar(),
    state: travelEndState("frontDoor"),
    promises: [
      travelPromise("frontDoor"),
      travelPromise("rearDoor"),
      {
        name: "the leaves clear the doorway",
        read: {
          type: "distance",
          from: { parts: ["rearLeaf"], align: { z: "max" } },
          to: { parts: ["frontLeaf"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "doorWidth" } },
      },
    ],
  },
  "cable-car-on-a-slope": {
    create: () => cableCar(),
    state: { hanger: 20 },
    promises: [
      {
        name: "the cable stays in the grip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hanger" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the swung cabin stays level across",
        read: {
          type: "distance",
          from: { site: "rearSeat" },
          to: { site: "frontSeat" },
          along: "x",
        },
        equals: 0,
      },
    ],
  },
  "cable-car-small": {
    create: () =>
      AutoMovieArchetypeCableCar.create({
        location: { file: "src/executable/cases/cableCarCases.ts", line: 125, column: 7 },
        hangerLength: 1.4,
        hangerDiameter: 0.08,
        cabinLength: 1.6,
        cabinWidth: 1.3,
        cabinHeight: 1.9,
        wall: 0.03,
        sill: 0.7,
        doorWidth: 0.6,
        seatHeight: 0.4,
        seatDepth: 0.35,
        mass: 320,
        build: { swing: 30, grip: { width: 2, height: 1.5, depth: 5 } },
      }),
    state: travelEndState({ hanger: "travel", frontDoor: "travel" }),
    promises: [
      MASS_PROMISE,
      facingPromise("floor", "y", 30),
      spanPromise("x", "cabinWidth", ["roof"]),
      {
        name: "the grip is as long as its author drew it",
        read: { type: "extent", parts: ["grip"], along: "z" },
        equals: 0.4,
      },
      {
        name: "a passenger stands between the benches",
        read: { type: "size", site: "floor", of: "depth" },
        equals: 0.84,
      },
    ],
  },
  "cable-car-doorway-too-wide": {
    create: () => cableCar({ doorWidth: 1.5 }),
    refused: "The open leaves stay beside the cabin.",
  },
  "cable-car-benches-through-each-other": {
    create: () => cableCar({ seatDepth: 1.2 }),
    refused: true,
  },
};
