import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeEasel } from "../../models/props/equipment/AutoMovieArchetypeEasel";
import { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { refusalCases } from "./internal/refusalCases";
import { travelEndState } from "./internal/travelEndState";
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

/** Every tooth is as high as stated and leaves hair room to the next. */
const TEETH: readonly IArchetypePromise[] = [
  {
    name: "a tooth hangs its height below the spine",
    each: "tooth-",
    read: { type: "extent", along: "y", parts: ["$"] },
    equals: { read: { type: "dimension", id: "toothHeight" } },
    within: 1e-9,
  },
  {
    name: "hair passes between two teeth",
    each: "tooth-",
    read: { type: "gap", from: ["$"], to: ["$next"] },
    least: { read: { type: "dimension", id: "toothGap" }, plus: -1e-9 },
  },
];

/** A wide comb whose author states its teeth too. */
function wideComb(change: Partial<AutoMovieArchetypeComb.IParams>) {
  return AutoMovieArchetypeComb.create({
    location: { file: "src/executable/cases/smallGoodsCases.ts", line: 64, column: 10 },
    length: 0.18,
    width: 0.05,
    thickness: 0.004,
    mass: 0.03,
    toothHeight: 0.03,
    toothWidth: 0.0022,
    toothGap: 0.0028,
    toothThickness: 0.002,
    ...change,
  });
}

/** A large bottle half full of this much milk, kilograms. */
function fullBottle(milk: number) {
  return AutoMovieArchetypeFeedingBottle.create({
    location: { file: "src/executable/cases/smallGoodsCases.ts", line: 74, column: 10 },
    height: 0.24,
    diameter: 0.07,
    teatLength: 0.04,
    teatDiameter: 0.03,
    mass: 0.2,
    teatMass: 0.015,
    milk: { mass: milk, level: 0.5 },
  });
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
  "goods-feeding-bottle-half-full": {
    create: () => fullBottle(0.12),
    promises: [
      RESTING,
      {
        name: "the hollow is open over the milk up through the teat's hole",
        read: {
          type: "crossings",
          from: { at: { y: 0.16 } },
          to: { at: { y: 0.3 } },
        },
        equals: 0,
      },
      {
        name: "the milk fills half of the hollow",
        read: { type: "extent", parts: ["milk"], along: "y" },
        equals: 0.0964,
      },
      {
        name: "the milk weighs what its author gave it",
        read: { type: "mass", parts: ["milk"] },
        equals: 0.12,
      },
    ],
  },
  "goods-feeding-bottle-of-milk-alone": {
    create: () => fullBottle(0.3),
    refused: "The milk leaves positive barrel mass.",
  },
  "goods-comb": {
    create: () => AutoMovieArchetypeComb.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 64, column: 19 }, ...CARE_INPUTS.comb }, 1),
    promises: [
      measures("z", "length"),
      measures("y", "width"),
      measures("x", "thickness"),
      ...TEETH,
    ],
  },
  "goods-comb-with-its-own-teeth": {
    create: () => wideComb({}),
    promises: [
      measures("z", "length"),
      measures("y", "width"),
      measures("x", "thickness"),
      ...TEETH,
    ],
  },
  ...refusalCases(wideComb, {
    "goods-comb-with-teeth-through-its-spine-refused": [
      { toothHeight: 0.05 },
      "Value outside The spine stands over the teeth.",
    ],
    "goods-comb-with-teeth-over-its-spine-refused": [
      { toothThickness: 0.005 },
      "Value outside The teeth are no thicker than the spine.",
    ],
    "goods-comb-with-closed-teeth-refused": [
      { toothGap: 0 },
      "Value outside Measured specimen span.",
    ],
  }),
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
  "goods-paper-sheet-pinched-far-in": {
    create: () => AutoMovieArchetypePaper.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 158, column: 19 }, format: "sheet", ...STATIONERY_INPUTS.paper, pinch: 0.05 }),
    promises: [
      {
        name: "the near pinch is where the author states it",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0.05,
        within: 1e-9,
      },
    ],
  },
  "goods-paper-sheet-pinched-past-its-head-refused": {
    create: () => AutoMovieArchetypePaper.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 174, column: 19 }, format: "sheet", ...STATIONERY_INPUTS.paper, pinch: 0.3 }),
    refused: "The pinch lies inside the near edge.",
  },
  "goods-map-of-five-panels-unfolded": {
    create: () => AutoMovieArchetypePaper.create({ location: { file: "src/executable/cases/smallGoodsCases.ts", line: 178, column: 19 }, format: "foldedMap", panels: 5, ...STATIONERY_INPUTS.map, width: 0.12, length: 0.22 }, 1),
    state: travelEndState({ fold: "travel", "fold-2": "travel", "fold-3": "travel", "fold-4": "travel" }),
    promises: [
      RESTING,
      {
        name: "the unfolded map is five panels wide",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" }, times: 5 },
        within: 1e-9,
      },
      {
        name: "it lies one layer thick",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "thickness" }, times: 0.2 },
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
