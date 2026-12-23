import { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise }from "./internal/travelPromise";

const FILE = "src/executable/cases/hairClipCases.ts";
const REFERENCE = AutoMovieArchetypeHairClip.REFERENCE;

/** Sizes of an author's own: a large clip, a long pin and a wide band. */
const OWN = {
  claw: {
    width: 0.1,
    height: 0.055,
    depth: 0.06,
    thickness: 0.005,
    jawAngle: 20,
    mass: 0.03,
    ring: 0.032,
    wingWidth: 0.045,
    wingSpread: 0.03,
  },
  bobby: {
    width: 0.008,
    length: 0.065,
    thickness: 0.0014,
    mass: 0.0009,
    crimp: 0.003,
  },
  headband: { width: 0.15, height: 0.125, thickness: 0.012, mass: 0.035 },
} as const;
/** Both ends of a line across the closed teeth, just above the ground. */
const ACROSS = {
  from: { at: { x: -0.1 * REFERENCE.clawClip.width, y: 0.002 } },
  to: { at: { x: 0.1 * REFERENCE.clawClip.width, y: 0.002 } },
};

const claw = (changes: Partial<typeof REFERENCE.clawClip> = {}) =>
  AutoMovieArchetypeHairClip.create({
    location: { file: FILE, line: 19, column: 3 },
    kind: "clawClip",
    ...REFERENCE.clawClip,
    ...changes,
  });

const bobby = (changes: Partial<typeof REFERENCE.bobbyPin> = {}) =>
  AutoMovieArchetypeHairClip.create({
    location: { file: FILE, line: 27, column: 3 },
    kind: "bobbyPin",
    ...REFERENCE.bobbyPin,
    ...changes,
  });

/** What the claw clip, bobby pin and headband promise. */
export const hairClipCases: Readonly<Record<string, IArchetypeCase>> = {
  "hairClip-clawClip": {
    create: () => claw(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "a closed tooth of the left jaw passes under the middle",
        read: { type: "crossings", ...ACROSS, parts: ["toothLeft1"] },
        least: 1,
      },
      {
        name: "teeth of the two jaws pass beside each other",
        read: { type: "gap", from: ["toothLeft1"], to: ["toothRight1"] },
        equals: {
          read: { type: "dimension", id: "depth" },
          times: 0.2,
          plus: { read: { type: "dimension", id: "thickness" }, times: -1 },
        },
      },
      facingPromise("wear", "y", 180),
    ],
  },
  "hairClip-clawClip-open": {
    create: () => claw(),
    state: { jawAngle: REFERENCE.clawClip.jawAngle },
    promises: [
      travelPromise("jawAngle"),
      {
        name: "the squeezed wings stay apart",
        read: { type: "gap", from: ["wingLeft"], to: ["wingRight"] },
        least: 1e-4,
      },
      {
        name: "squeezed wings leave the middle under the hinge free",
        read: { type: "crossings", ...ACROSS },
        equals: 0,
      },
    ],
  },
  "hairClip-bobbyPin": {
    create: () => bobby(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the tip lies the pin's length from the bend",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { site: "tip" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" } },
      },
      facingPromise("tip", "z", 0),
    ],
  },
  "hairClip-headband": {
    create: () =>
      AutoMovieArchetypeHairClip.create({
        location: { file: FILE, line: 90, column: 7 },
        kind: "headband",
        ...REFERENCE.headband,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the arch leaves its width free inside",
        read: { type: "extent", along: "x" },
        equals: {
          read: { type: "dimension", id: "width" },
          plus: { read: { type: "dimension", id: "thickness" }, times: 2 },
        },
      },
      {
        name: "the arch rises its height and more over its tips",
        read: {
          type: "distance",
          from: { site: "leftTip" },
          to: { site: "crownWear" },
          along: "y",
        },
        least: { read: { type: "dimension", id: "height" } },
      },
      facingPromise("crownWear", "y", 180),
    ],
  },
  "hairClip-clawClip-own-sizes": {
    create: () => claw(OWN.claw),
    state: { jawAngle: OWN.claw.jawAngle },
    promises: [
      travelPromise("jawAngle"),
      spanPromise("z", "wingWidth", ["wingLeft"]),
      ...placedAt("jawAngle", {
        x: 0,
        y: OWN.claw.ring + OWN.claw.thickness / 2,
        z: 0,
      }),
      {
        name: "the squeezed wings stay apart",
        read: { type: "gap", from: ["wingLeft"], to: ["wingRight"] },
        least: 1e-4,
      },
    ],
  },
  "hairClip-bobbyPin-own-sizes": {
    create: () => bobby(OWN.bobby),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the two prongs lie their width apart",
        read: { type: "extent", along: "x" },
        equals: OWN.bobby.width + OWN.bobby.thickness,
        within: 1e-9,
      },
    ],
  },
  "hairClip-headband-own-sizes": {
    create: () =>
      AutoMovieArchetypeHairClip.create({
        location: { file: FILE, line: 160, column: 7 },
        kind: "headband",
        ...OWN.headband,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the arch leaves its width free inside",
        read: { type: "extent", along: "x" },
        equals: OWN.headband.width + 2 * OWN.headband.thickness,
      },
    ],
  },
  "hairClip-clawClip-past-its-stop": {
    create: () => claw(),
    state: { jawAngle: 60 },
    refused: "Coordinate outside travel on jawAngle",
  },
  ...refusalCases(claw, {
    "hairClip-clawClip-wings-turned-through": [{ jawAngle: 60 }, "wingLeft enters"],
    "hairClip-clawClip-narrow-wings-turned-through": [
      { width: 0.04, height: 0.05, jawAngle: 45 },
      "wingLeft enters",
    ],
    "hairClip-clawClip-wings-that-touch": [{ width: 0.012 }, "wingLeft enters"],
    "hairClip-clawClip-lower-than-its-hinge": [{ height: 0.01 }, "The wings rise above the hinge."],
    "hairClip-clawClip-teeth-that-meet": [{ depth: 0.015 }, "toothLeft0 enters"],
  }),
  ...refusalCases(bobby, {
    "hairClip-bobbyPin-all-bend": [{ length: 0.008 }, "The prongs run on past the bend."],
    "hairClip-bobbyPin-without-room": [{ width: 0.0015 }, "The bend leaves room for hair between the prongs."],
    "hairClip-bobbyPin-crimped-shut": [{ crimp: 0.0055 }, "A crimp stays off the straight prong."],
  }),
};
