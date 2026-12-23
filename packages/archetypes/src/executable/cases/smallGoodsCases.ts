import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeEasel } from "../../models/props/equipment/AutoMovieArchetypeEasel";
import { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans one of its own dimensions along one axis. */
function measures(
  along: "x" | "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** The facts that make each small good right. */
export const smallGoodsCases: Readonly<Record<string, IArchetypeCase>> = {
  "goods-feeding-bottle": {
    create: () => AutoMovieArchetypeFeedingBottle.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 40, column: 19 }, height: 0.18, diameter: 0.06, teatLength: 0.03, teatDiameter: 0.016, mass: 0.22, teatMass: 0.012 }),
    promises: [
      RESTING,
      {
        name: "the teat's tip is at the bottle's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "teat" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "a hand closes round the barrel's whole width",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "extent", parts: ["barrel"], along: "x" } },
        within: 1e-9,
      },
    ],
  },
  "goods-comb": {
    create: () => AutoMovieArchetypeComb.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 64, column: 19 }, ...CARE_INPUTS.comb }, 1),
    promises: [
      measures("z", "length"),
      measures("y", "width"),
      measures("x", "thickness"),
    ],
  },
  "goods-tissue": {
    create: () => AutoMovieArchetypeTissue.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 72, column: 19 }, ...CARE_INPUTS.tissue }, 1),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "thickness"),
      measures("z", "length"),
    ],
  },
  "goods-paper-sheet": {
    create: () => AutoMovieArchetypePaper.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 79, column: 19 },  format: "sheet", ...STATIONERY_INPUTS.paper }),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "thickness"),
      measures("z", "length"),
      {
        name: "the near pinch is 2 cm in from the near edge, as the facade states",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0.02,
        within: 1e-9,
      },
    ],
  },
  "goods-folded-map-overopened-refused": {
    create: () => AutoMovieArchetypePaper.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 99, column: 19 },  format: "foldedMap", ...STATIONERY_INPUTS.map }, 1),
    state: { fold: 181 },
    refused: "Coordinate outside travel on fold",
  },
  "goods-easel": {
    create: () => AutoMovieArchetypeEasel.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 105, column: 19 }, ...TABLETOP_INPUTS.easel }),
    promises: [
      RESTING,
      {
        name: "the canvas is centred its stated centre height above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "canvas" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "centre" } },
        within: 1e-9,
      },
      ...(["leg1", "leg-1"] as const).map((leg): IArchetypePromise => ({
        name: `${leg} stands against the back of the canvas`,
        read: {
          type: "distance",
          from: { parts: ["canvas"], align: { z: "max" } },
          to: { parts: [leg], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      })),
      {
        name: "the third leg stands on the floor behind",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["legBack"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
};
