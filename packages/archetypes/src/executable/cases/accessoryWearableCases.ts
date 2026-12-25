import { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeAccessoryWearable.REFERENCE;

const belt = (changes: Partial<typeof REFERENCE.belt> & { waist?: number } = {}) =>
  AutoMovieArchetypeAccessoryWearable.create({
    kind: "belt",
    ...REFERENCE.belt,
    ...changes,
  });

const fastened = (changes: Partial<typeof REFERENCE.fastenedBelt> = {}) =>
  AutoMovieArchetypeAccessoryWearable.create({
    kind: "fastenedBelt",
    ...REFERENCE.fastenedBelt,
    ...changes,
  });

/** What the open and the fastened belt promise. */
export const accessoryWearableCases: Readonly<Record<string, IArchetypeCase>> = {
  "accessoryWearable-belt": {
    create: () => belt(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "length"),
      spanPromise("z", "width", ["strap"]),
      spanPromise("z", "buckleWidth", ["buckle"]),
      facingPromise("tongueTip", "x", 180),
      facingPromise("pin", "y", 0),
      {
        name: "the pin lies on the strap",
        read: {
          type: "distance",
          from: { parts: ["strap"], align: { y: "max" } },
          to: { parts: ["pin"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "accessoryWearable-belt-pin-lifted": {
    create: () => belt(),
    state: travelEndState("pinHinge"),
    promises: [
      travelPromise("pinHinge"),
      facingPromise("pin", "y", REFERENCE.belt.pinTravel),
      {
        name: "the lifted pin leaves the frame open for the tongue",
        read: {
          type: "distance",
          from: { site: "buckle" },
          to: { parts: ["pin"], align: { x: "max" } },
          along: "x",
        },
        most: 0,
      },
    ],
  },
  "accessoryWearable-belt-pin-past-its-stop": {
    create: () => belt(),
    state: { pinHinge: 130 },
    faults: "Coordinate outside travel on pinHinge",
  },
  "accessoryWearable-fastenedBelt": {
    create: () => fastened(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "buckleWidth", ["buckle"]),
      {
        name: "the strap leaves its breadth free inside",
        read: { type: "extent", along: "x", parts: ["strap"] },
        equals: {
          read: { type: "dimension", id: "breadth" },
          plus: { read: { type: "dimension", id: "thickness" }, times: 2 },
        },
      },
      {
        name: "the tongue runs on past the buckle and the keeper",
        read: {
          type: "crossings",
          from: { at: { x: 0.08, y: 0.025 } },
          to: { at: { x: 0.08, y: 0.025, z: 0.2 } },
          parts: ["tongue"],
        },
        least: 1,
      },
      {
        name: "the keeper lies beside the buckle",
        read: { type: "gap", from: ["keeper"], to: ["buckle"] },
        least: 0.001,
      },
      {
        name: "the keeper holds the tongue",
        read: { type: "gap", from: ["keeper"], to: ["tongue"] },
        most: 0,
      },
      facingPromise("wear", "y", 0),
    ],
  },
  "accessoryWearable-belt-wide": {
    create: () => belt({ width: 0.05, buckleWidth: 0.07, thickness: 0.005 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "length"),
      spanPromise("z", "width", ["strap"]),
      spanPromise("z", "buckleWidth", ["buckle"]),
    ],
  },
  "accessoryWearable-fastenedBelt-slim": {
    create: () => fastened({ breadth: 0.26, depth: 0.18, thickness: 0.003 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("y", "buckleWidth", ["buckle"]),
      {
        name: "the keeper lies beside the buckle",
        read: { type: "gap", from: ["keeper"], to: ["buckle"] },
        least: 0.001,
      },
      {
        name: "the keeper holds the tongue",
        read: { type: "gap", from: ["keeper"], to: ["tongue"] },
        most: 0,
      },
    ],
  },
  "accessoryWearable-fastenedBelt-too-narrow-for-its-keeper": {
    create: () => fastened({ breadth: 0.08 }),
    faults: true,
  },
  "accessoryWearable-belt-that-closes": {
    create: () => belt({ waist: 0.85 }),
    promises: [RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "length"), facingPromise("tongueTip", "x", 180)],
  },
  "accessoryWearable-belt-as-thick-as-wide": {
    create: () => belt({ width: 0.003 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "accessoryWearable-fastenedBelt-as-thick-as-wide": {
    create: () => fastened({ width: 0.003 }),
    promises: [MASS_PROMISE],
  },
  ...faultyCases(belt, {
    "accessoryWearable-belt-shorter-than-the-waist": [{ waist: 1.2 }, "The strap goes round the waist and through its buckle."],
    "accessoryWearable-belt-without-strap": [{ length: 0.14 }, "A strap runs between the tongue and the keeper."],
    "accessoryWearable-belt-wider-than-its-buckle": [{ buckleWidth: 0.03 }, "The strap passes through the buckle's frame."],
    "accessoryWearable-belt-pin-into-strap": [{ pinTravel: 200 }, "A pin turned half round lies on the strap behind it."],
  }),
  ...faultyCases(fastened, {
    "accessoryWearable-fastenedBelt-wider-than-its-buckle": [{ buckleWidth: 0.03 }, "The strap passes through the buckle's frame."],
  }),
};
