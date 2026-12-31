import { AutoMovieArchetypeDrawerUnit } from "../../templates/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "../../templates/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeMattress } from "../../templates/furniture/AutoMovieArchetypeMattress";
import { AutoMovieArchetypeFireTorch } from "../../templates/props/AutoMovieArchetypeFireTorch";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { LIGHT_INPUTS } from "./internal/LIGHT_INPUTS";
import { AutoMovieArchetypeLantern } from "../../templates/props/AutoMovieArchetypeLantern";
import { AutoMovieArchetypePendantLamp } from "../../templates/props/AutoMovieArchetypePendantLamp";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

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

/** The facts that make each furnishing and standing lamp right. */
export const furnishingCases: Readonly<Record<string, IArchetypeCase>> = {
  "furnishing-loose-mattress": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMattress.part(
        { ...FURNITURE_INPUTS.bed.mattress }), { seed: 1 }),
    promises: [
      STANDING,
      spans("x", "width"),
      spans("y", "thickness"),
      spans("z", "length"),
    ],
  },
  "furnishing-filing-cabinet-shut": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDrawerUnit.part(
        { kind: "filingCabinet", ...FURNITURE_INPUTS.storage.filingCabinet }), { seed: 1 }),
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
      asPartCase("case", AutoMovieArchetypeDrawerUnit.part(
        { kind: "filingCabinet", ...FURNITURE_INPUTS.storage.filingCabinet }), { seed: 1 }),
    state: { drawer1: 0.15 },
    // A drawer drawn out adds its travel to the cabinet's depth.
    promises: [spans("z", "depth", ["side-left", "front-1"], 0.15)],
  },
  "furnishing-chest-of-drawers": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDrawerUnit.part(
        { kind: "chest", ...FURNITURE_INPUTS.storage.chest }), { seed: 1 }),
    promises: [STANDING, spans("x", "width"), spans("y", "height")],
  },
  "furnishing-wardrobe": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHingedCabinet.part(
        { kind: "wardrobe", ...FURNITURE_INPUTS.storage.wardrobe }), { seed: 1 }),
    promises: [STANDING, spans("x", "width"), spans("y", "height")],
  },
  "furnishing-locker": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeHingedCabinet.part(
        { kind: "locker", ...FURNITURE_INPUTS.storage.locker }), { seed: 1 }),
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
      AutoMovieArchetypePendantLamp.part({
        kg: LIGHT_INPUTS.pendant.mass,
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
      AutoMovieArchetypeLantern.part({ ...LIGHT_INPUTS.lantern }),
    promises: [
      STANDING,
      spans("y", "overall", ["fount", "globe", "cap"]),
      // The raised bail tops the lantern.
      spans("y", "bail"),
    ],
  },
  "furnishing-fire-torch": {
    create: () =>
      AutoMovieArchetypeFireTorch.part({
        ...LIGHT_INPUTS.fireTorch,
        kg: LIGHT_INPUTS.fireTorch.mass,
      }),
    promises: [
      STANDING,
      spans("y", "length"),
      spans("x", "headDiameter", ["head"]),
    ],
  },
};
