import { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise }from "./internal/spanPromise";

const FILE = "src/executable/cases/jewelrySmallCases.ts";
const REFERENCE = AutoMovieArchetypeJewelrySmall.REFERENCE;

const earring = (changes: Partial<typeof REFERENCE.earring> = {}) =>
  AutoMovieArchetypeJewelrySmall.create({
    location: { file: FILE, line: 13, column: 3 },
    kind: "earring",
    side: "left",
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
  }),
  ...refusalCases(bracelet, {
    "jewelrySmall-bracelet-all-wire": [{ diameter: 0.01 }, "A bangle has an opening inside its wire."],
  }),
  ...refusalCases(hairpin, {
    "jewelrySmall-decorativeHairpin-prongs-that-meet": [{ ornamentDiameter: 0.005 }, "The two prongs lie apart behind the ornament."],
    "jewelrySmall-decorativeHairpin-shorter-than-its-ornament": [{ ornamentDiameter: 0.1 }, "The prongs reach out of the ornament."],
  }),
};
