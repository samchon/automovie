import { AutoMovieArchetypeAccessoryWearable } from "../../templates/props/AutoMovieArchetypeAccessoryWearable";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeAccessoryWearable.REFERENCE;
const beltMass = {
  name: "the belt weighs its authored kilograms",
  read: { type: "mass" },
  equals: REFERENCE.mass,
} as const;

const belt = (changes: Partial<AutoMovieArchetypeAccessoryWearable.IParams> = {}) =>
  AutoMovieArchetypeAccessoryWearable.part({ ...REFERENCE, ...changes, kg: changes.mass ?? REFERENCE.mass });

/** A belt that is as long as the estimated waist needs. */
const { length: _, ...STRAP } = REFERENCE;
const fitted = (changes: Partial<AutoMovieArchetypeAccessoryWearable.IParams> = {}) =>
  AutoMovieArchetypeAccessoryWearable.part({
    ...STRAP,
    waist: AutoMovieArchetypeAccessoryWearable.WAIST,
    ...changes,
    kg: changes.mass ?? STRAP.mass,
  });

/** What an open and a closed belt promise. */
export const accessoryWearableCases: Readonly<Record<string, IArchetypeCase>> = {
  "accessoryWearable-belt": {
    create: () => belt(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      beltMass,
      { name: "the open belt spans the reference length", read: { type: "extent", along: "x" }, equals: REFERENCE.length },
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
      facingPromise("pin", "y", REFERENCE.pinTravel),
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
  "accessoryWearable-belt-closed": {
    create: () => fitted(),
    state: { closed: 1 },
    promises: [
      MASS_PROMISE,
      beltMass,
      facingPromise("wear", "z", 0),
      {
        name: "the closed belt goes round the waist's depth, and its layers lie on that",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 0.03,
      },
      {
        name: "the closed belt goes round the waist's breadth",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "breadth" } },
        within: 0.03,
      },
      {
        name: "the tongue has run on through the buckle",
        read: { type: "distance", from: { site: "buckle" }, to: { site: "tongueTip" }, along: "x" },
        most: -0.05,
      },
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
  "accessoryWearable-belt-fitted-slim": {
    create: () => fitted({ waist: { breadth: 0.26, depth: 0.18 }, thickness: 0.003, lap: 60 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "length"),
      spanPromise("z", "buckleWidth", ["buckle"]),
      {
        name: "the keeper lies behind the buckle",
        read: { type: "gap", from: ["keeper"], to: ["buckle"] },
        least: 0.001,
      },
    ],
  },
  "accessoryWearable-belt-that-closes": {
    create: () => belt({ waist: 0.85 }),
    promises: [RESTING_PROMISE, MASS_PROMISE, beltMass, spanPromise("x", "length"), facingPromise("tongueTip", "x", 180)],
  },
  "accessoryWearable-belt-as-thick-as-wide": {
    create: () => belt({ width: 0.003 }),
    promises: [RESTING_PROMISE, MASS_PROMISE, beltMass],
  },
  "accessoryWearable-belt-own-loop": {
    create: () => belt({ loop: { behind: 2.5, width: 3, height: 4 } }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      beltMass,
      {
        name: "the keeper is as wide along the strap as stated",
        read: { type: "extent", along: "x", parts: ["keeper"] },
        equals: { read: { type: "dimension", id: "thickness" }, times: 3 },
      },
      {
        name: "the keeper stands as high over the strap as stated",
        read: { type: "extent", along: "y", parts: ["keeper"] },
        equals: { read: { type: "dimension", id: "thickness" }, times: 4 },
      },
      {
        name: "the keeper stands further behind the buckle as stated",
        read: { type: "gap", from: ["keeper"], to: ["buckle"] },
        least: 0.08,
      },
    ],
  },
  ...faultyCases(belt, {
    "accessoryWearable-belt-shorter-than-the-waist": [{ waist: 1.2 }, "The strap goes round the waist and through its buckle."],
    "accessoryWearable-belt-shorter-than-an-eccentric-waist": [{ length: 0.85, buckleWidth: 0.05, waist: { breadth: 0.4, depth: 0.1 } }, "The strap goes round the waist and through its buckle."],
    "accessoryWearable-belt-shorter-than-the-waist-centerline": [{ length: 0.855, buckleWidth: 0.05, thickness: 0.004, waist: 0.8 }, "The strap goes round the waist and through its buckle."],
    "accessoryWearable-belt-without-strap": [{ length: 0.14 }, "A strap runs between the tongue and the keeper."],
    "accessoryWearable-belt-loop-past-tongue": [{ loop: { behind: 20 } }, "A strap runs between the tongue and the keeper."],
    "accessoryWearable-belt-wider-than-its-buckle": [{ buckleWidth: 0.03 }, "The strap passes through the buckle's frame."],
    "accessoryWearable-belt-pin-into-strap": [{ pinTravel: 200 }, "A pin turned half round lies on the strap behind it."],
    "accessoryWearable-belt-round-no-waist": [{ waist: { breadth: 0, depth: 0.2 } }, "A closed belt leaves room from side to side."],
  }),
};
