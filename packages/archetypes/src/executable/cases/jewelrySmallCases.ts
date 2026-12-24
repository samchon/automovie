import { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { spanPromise }from "./internal/spanPromise";

const FILE = "src/executable/cases/jewelrySmallCases.ts";
const REFERENCE = AutoMovieArchetypeJewelrySmall.REFERENCE;

/** A wide hoop with a short drop for the other ear, of an author's own. */
const OWN_EARRING = {
  hoopDiameter: 0.022,
  dropLength: 0.012,
  stoneDiameter: 0.006,
  wire: 0.0009,
  swing: 40,
  mass: 0.004,
} as const;
/** From the hoop's wire down to the middle of the stone, swung aside. */
const swungStone = (
  { stoneDiameter, dropLength, wire }: typeof REFERENCE.earring,
  degrees: number,
): number =>
  (stoneDiameter / 2 + dropLength + wire / 2) *
  Math.sin((degrees * Math.PI) / 180);
const earring = (
  changes: Partial<typeof REFERENCE.earring> = {},
  side: "left" | "right" = "left",
) =>
  AutoMovieArchetypeJewelrySmall.create({
    location: { file: FILE, line: 13, column: 3 },
    kind: "earring",
    side,
    ...REFERENCE.earring,
    ...changes,
  });

const bracelet = (changes: Partial<typeof REFERENCE.bracelet> = {}) =>
  AutoMovieArchetypeJewelrySmall.create({
    location: { file: FILE, line: 22, column: 3 },
    kind: "bracelet",
    ...REFERENCE.bracelet,
    ...changes,
  });

const hairpin = (changes: Partial<typeof REFERENCE.decorativeHairpin> = {}) =>
  AutoMovieArchetypeJewelrySmall.create({
    location: { file: FILE, line: 30, column: 3 },
    kind: "decorativeHairpin",
    ...REFERENCE.decorativeHairpin,
    ...changes,
  });

/** What the earring, bracelet and decorative hairpin promise. */
export const jewelrySmallCases: Readonly<Record<string, IArchetypeCase>> = {
  "jewelrySmall-earring": {
    create: () => earring(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the hoop, the drop and the stone hang one under another",
        read: { type: "extent", along: "y" },
        equals:
          REFERENCE.earring.hoopDiameter +
          REFERENCE.earring.dropLength +
          REFERENCE.earring.stoneDiameter,
      },
      facingPromise("wearLobeLeft", "y", 180),
    ],
  },
  "jewelrySmall-earring-swung": {
    create: () => earring(),
    state: travelEndState("dropSwing"),
    promises: [
      travelPromise("dropSwing"),
      ...placedAt("pinchGrip", { z: -swungStone(REFERENCE.earring, 60) }),
    ],
  },
  "jewelrySmall-earring-own-sizes": {
    create: () => earring(OWN_EARRING, "right"),
    state: travelEndState("dropSwing", "reverse"),
    promises: [
      MASS_PROMISE,
      travelPromise("dropSwing", "reverse"),
      facingPromise("wearLobeRight", "y", 180),
      ...placedAt("pinchGrip", { z: swungStone(OWN_EARRING, OWN_EARRING.swing) }),
    ],
  },
  "jewelrySmall-bracelet-own-sizes": {
    create: () => bracelet({ diameter: 0.058, wire: 0.009, mass: 0.045 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "diameter"),
      {
        name: "the opening is the bangle less its wire on both sides",
        read: { type: "size", site: "wearWrist", of: "radius" },
        equals: 0.058 / 2 - 0.009,
      },
    ],
  },
  "jewelrySmall-decorativeHairpin-own-sizes": {
    create: () =>
      hairpin({ length: 0.12, wire: 0.002, ornamentDiameter: 0.012, prongSpacing: 0.005, mass: 0.012 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      {
        name: "the prongs lie their own spacing apart",
        read: { type: "distance", from: { parts: ["rightProng"] }, to: { parts: ["leftProng"] }, along: "x" },
        equals: { read: { type: "dimension", id: "prongSpacing" } },
      },
    ],
  },
  "jewelrySmall-bracelet": {
    create: () => bracelet(),
    promises: [RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter")],
  },
  "jewelrySmall-decorativeHairpin": {
    create: () => hairpin(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "ornamentDiameter", ["ornament"]),
      {
        name: "a prong comes down to the ground at its tip",
        read: { type: "extent", along: "y", end: "min", parts: ["leftProng"] },
        equals: 0,
      },
      facingPromise("wearHair", "z", 0),
    ],
  },
  ...refusalCases(earring, {
    "jewelrySmall-earring-hoop-all-wire": [{ hoopDiameter: 0.0025 }, "A hoop has an opening inside its wire."],
    "jewelrySmall-earring-stone-thinner-than-wire": [{ stoneDiameter: 0.0005 }, "The stone is thicker than the wire that holds it."],
    "jewelrySmall-earring-swung-over": [{ swing: 95 }, "The drop hangs below its hoop all the way."],
  }),
  ...refusalCases(bracelet, {
    "jewelrySmall-bracelet-all-wire": [{ diameter: 0.01 }, "A bangle has an opening inside its wire."],
  }),
  ...refusalCases(hairpin, {
    "jewelrySmall-decorativeHairpin-prongs-that-meet": [{ prongSpacing: 0.001 }, "leftProng enters"],
    "jewelrySmall-decorativeHairpin-prongs-beside-the-ornament": [{ prongSpacing: 0.018 }, "Both prongs start inside the ornament."],
    "jewelrySmall-decorativeHairpin-shorter-than-its-ornament": [{ ornamentDiameter: 0.1 }, "The prongs reach out of the ornament."],
  }),
};
