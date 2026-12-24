import { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeMattress } from "../../models/furniture/AutoMovieArchetypeMattress";
import { AutoMovieArchetypeFireTorch } from "../../models/props/equipment/AutoMovieArchetypeFireTorch";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { LIGHT_INPUTS } from "./internal/LIGHT_INPUTS";
import { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the floor it stands on. */
const STANDING: IArchetypePromise = {
  name: "the model stands at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
  plus: number = 0,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension }, plus },
    within: 1e-9,
  };
}

/** The model's highest point is the ceiling hook it hangs from. */
const HUNG: IArchetypePromise = {
  name: "the lamp hangs below its hook",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "max" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

const location = {
  file: "src/executable/cases/furnishingCases.ts",
  line: 52,
  column: 1,
} as const;

/** The facts that make each furnishing and standing lamp right. */
export const furnishingCases: Readonly<Record<string, IArchetypeCase>> = {
  "furnishing-loose-mattress": {
    create: () =>
      AutoMovieArchetypeMattress.create(
        { location, ...FURNITURE_INPUTS.bed.mattress },
        1,
      ),
    promises: [
      STANDING,
      spans("x", "width"),
      spans("y", "thickness"),
      spans("z", "length"),
    ],
  },
  "furnishing-filing-cabinet-shut": {
    create: () =>
      AutoMovieArchetypeDrawerUnit.create(
        { location, kind: "filingCabinet", ...FURNITURE_INPUTS.storage.filingCabinet },
        1,
      ),
    promises: [
      STANDING,
      spans("x", "width"),
      spans("y", "height"),
      // The pulls stand out of it.
      spans("z", "depth", ["side-left", "front-1"]),
    ],
  },
  "furnishing-filing-cabinet-open": {
    create: () =>
      AutoMovieArchetypeDrawerUnit.create(
        { location, kind: "filingCabinet", ...FURNITURE_INPUTS.storage.filingCabinet },
        1,
      ),
    state: { drawer1: 0.15 },
    // A drawer drawn out adds its travel to the cabinet's depth.
    promises: [spans("z", "depth", ["side-left", "front-1"], 0.15)],
  },
  "furnishing-chest-of-drawers": {
    create: () =>
      AutoMovieArchetypeDrawerUnit.create(
        { location, kind: "chest", ...FURNITURE_INPUTS.storage.chest },
        1,
      ),
    promises: [STANDING, spans("x", "width"), spans("y", "height")],
  },
  "furnishing-wardrobe": {
    create: () =>
      AutoMovieArchetypeHingedCabinet.create(
        { location, kind: "wardrobe", ...FURNITURE_INPUTS.storage.wardrobe },
        1,
      ),
    promises: [STANDING, spans("x", "width"), spans("y", "height")],
  },
  "furnishing-locker": {
    create: () =>
      AutoMovieArchetypeHingedCabinet.create(
        { location, kind: "locker", ...FURNITURE_INPUTS.storage.locker },
        1,
      ),
    // A locker's height is its body's, which stands on its legs.
    promises: [
      STANDING,
      spans("x", "width"),
      spans("y", "height", ["side-left"]),
      spans("y", "legs", ["leg-1"]),
    ],
  },
  "furnishing-pendant-lamp": {
    create: () =>
      AutoMovieArchetypePendantLamp.create({
        location,
        ...LIGHT_INPUTS.pendant,
      }),
    promises: [
      HUNG,
      spans("y", "cord", ["cord"]),
      spans("y", "height", ["shade"]),
      spans("x", "shade", ["shade"]),
      {
        name: "the shade hangs at the cord's end",
        read: {
          type: "distance",
          from: { parts: ["cord"], align: { y: "min" } },
          to: { parts: ["shade"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "furnishing-hurricane-lantern": {
    create: () =>
      AutoMovieArchetypeLantern.create({ location, ...LIGHT_INPUTS.lantern }),
    promises: [
      STANDING,
      spans("y", "overall", ["fount", "globe", "cap"]),
      // The raised bail tops the lantern.
      spans("y", "bail"),
    ],
  },
  "furnishing-fire-torch": {
    create: () =>
      AutoMovieArchetypeFireTorch.create({
        location,
        ...LIGHT_INPUTS.fireTorch,
      }),
    promises: [
      STANDING,
      spans("y", "length"),
      spans("x", "headDiameter", ["head"]),
    ],
  },
};
