import { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What the earring, bracelet and decorative hairpin promise. */
export const jewelrySmallCases: Readonly<Record<string, IArchetypeCase>> = {
  "jewelrySmall-earring": {
    create: () => AutoMovieArchetypeJewelrySmall.create({ location: { file: "src/executable/cases/jewelrySmallCases.ts", line: 9, column: 19 }, kind: "earring", side: "left", ...AutoMovieArchetypeJewelrySmall.REFERENCE.earring }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "stoneDiameter", ["stone"])],
  },
  "jewelrySmall-bracelet": {
    create: () => AutoMovieArchetypeJewelrySmall.create({ location: { file: "src/executable/cases/jewelrySmallCases.ts", line: 13, column: 19 }, kind: "bracelet", ...AutoMovieArchetypeJewelrySmall.REFERENCE.bracelet }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "diameter")],
  },
  "jewelrySmall-decorativeHairpin": {
    create: () => AutoMovieArchetypeJewelrySmall.create({ location: { file: "src/executable/cases/jewelrySmallCases.ts", line: 17, column: 19 }, kind: "decorativeHairpin", ...AutoMovieArchetypeJewelrySmall.REFERENCE.decorativeHairpin }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "ornamentDiameter", ["ornament"])],
  },
  "jewelrySmall-without-mass": {
    create: () => AutoMovieArchetypeJewelrySmall.create({ location: { file: "src/executable/cases/jewelrySmallCases.ts", line: 21, column: 19 }, kind: "bracelet", ...AutoMovieArchetypeJewelrySmall.REFERENCE.bracelet, mass: 0 }, 1),
    refused: true,
  },
};
