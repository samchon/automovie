import { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/jewelrySmallCases.ts";
const REFERENCE = AutoMovieArchetypeJewelrySmall.REFERENCE;

const hairpin = (changes: { ornamentDiameter?: number } = {}) =>
  AutoMovieArchetypeJewelrySmall.create({
    location: { file: FILE, line: 12, column: 3 },
    kind: "decorativeHairpin",
    ...REFERENCE.decorativeHairpin,
    ...changes,
  });

/** What the earring, bracelet and decorative hairpin promise. */
export const jewelrySmallCases: Readonly<Record<string, IArchetypeCase>> = {
  "jewelrySmall-earring": {
    create: () =>
      AutoMovieArchetypeJewelrySmall.create({
        location: { file: FILE, line: 23, column: 7 },
        kind: "earring",
        side: "left",
        ...REFERENCE.earring,
      }),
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
  "jewelrySmall-bracelet": {
    create: () =>
      AutoMovieArchetypeJewelrySmall.create({
        location: { file: FILE, line: 45, column: 7 },
        kind: "bracelet",
        ...REFERENCE.bracelet,
      }),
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
  "jewelrySmall-decorativeHairpin-shorter-than-its-ornament": {
    create: () => hairpin({ ornamentDiameter: 0.1 }),
    refused: true,
  },
};
