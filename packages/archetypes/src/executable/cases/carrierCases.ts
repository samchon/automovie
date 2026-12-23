import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { HANDLE_CLEARANCE } from "./HANDLE_CLEARANCE";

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
function spans(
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

/** A site stands as far along an axis as one dimension reaches. */
function reaches(
  site: string,
  along: "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the ${site} is at the model's ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/**
 * The zipper's tab is held half the zipper's travel to one side of the pouch's
 * middle: shut at `-1`, run its whole travel at `1`.
 */
function tabAt(side: -1 | 1): IArchetypePromise {
  return {
    name: `the zipper's tab is half its travel ${side < 0 ? "behind" : "ahead of"} the pouch's middle; the travel is authored`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { site: "thumb" },
      along: "x",
    },
    equals: { read: { type: "size", site: "zipper", of: "travel" }, times: 0.5 * side },
    within: 1e-9,
  };
}

/** The facts that make each carried container right. */
export const carrierCases: Readonly<Record<string, IArchetypeCase>> = {
  "carrier-serving-tray": {
    create: () =>
      AutoMovieArchetypeServingTray.create(
        {
          location: { file: "src/executable/cases/carrierCases.ts", line: 77, column: 7 },
          model: "smorling",
          ...TABLETOP_INPUTS.tray,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
    ],
  },
  "carrier-basket-under-bar": {
    create: () =>
      AutoMovieArchetypeCarryBasket.create(
        {
          location: { file: "src/executable/cases/carrierCases.ts", line: 96, column: 7 },
          model: "risatorp25",
          ...TABLETOP_INPUTS.basket,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("x", "width"),
      {
        // The bar's posts are thicker than the walls they stand on.
        name: "the basket's walls span its depth",
        read: {
          type: "extent",
          along: "z",
          parts: ["wallFront", "wallBack", "wallLeft", "wallRight"],
        },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 1e-9,
      },
      {
        name: "a hand passes between the rim and the carrying bar's underside (NIOSH 94-110)",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "handle" },
          along: "y",
        },
        least: {
          read: { type: "dimension", id: "height" },
          plus: {
            read: { type: "size", site: "handle", of: "aperture" },
            times: 0.5,
            plus: HANDLE_CLEARANCE,
          },
        },
        within: 1e-9,
      },
    ],
  },
  "carrier-cargo-pod": {
    create: () =>
      AutoMovieArchetypeCargoPod.create({
        location: {
          file: "src/executable/cases/carrierCases.ts",
          line: 136,
          column: 7,
        },
        width: 0.5,
        height: 0.4,
        depth: 0.3,
        mass: 1,
      }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      reaches("top", "y", "height"),
    ],
  },
  "carrier-plank-coffer": {
    create: () =>
      AutoMovieArchetypePlankCoffer.create({
        location: {
          file: "src/executable/cases/carrierCases.ts",
          line: 146,
          column: 7,
        },
        width: 0.5,
        height: 0.4,
        depth: 0.3,
        mass: 1,
      }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      reaches("top", "y", "height"),
    ],
  },
  "carrier-coil-basket": {
    create: () =>
      AutoMovieArchetypeScenicBasket.create({
        location: {
          file: "src/executable/cases/carrierCases.ts",
          line: 156,
          column: 7,
        },
        kind: "coilBasket",
        width: 0.5,
        height: 0.4,
        depth: 0.3,
        mass: 1,
      }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      reaches("top", "y", "height"),
    ],
  },
  "carrier-fish-basket": {
    create: () =>
      AutoMovieArchetypeScenicBasket.create({
        location: {
          file: "src/executable/cases/carrierCases.ts",
          line: 166,
          column: 7,
        },
        kind: "woodenFishBasket",
        width: 0.5,
        height: 0.4,
        depth: 0.3,
        mass: 1,
      }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
    ],
  },
  "carrier-zipper-pouch-shut": {
    create: () =>
      AutoMovieArchetypeZipperPouch.create({
        location: {
          file: "src/executable/cases/carrierCases.ts",
          line: 171,
          column: 7,
        },
      }),
    promises: [RESTING, tabAt(-1)],
  },
  "carrier-zipper-pouch-open": {
    create: () =>
      AutoMovieArchetypeZipperPouch.create({
        location: {
          file: "src/executable/cases/carrierCases.ts",
          line: 183,
          column: 7,
        },
      }),
    state: { zipper: 0.18 },
    promises: [tabAt(1)],
  },
  "carrier-squeeze-tube": {
    create: () => AutoMovieArchetypeSqueezeTube.create({ location: { file: "src/executable/cases/carrierCases.ts", line: 168, column: 19 }, ...CARE_INPUTS.tube }, 1),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("z", "length"),
      reaches("face", "z", "length"),
    ],
  },
};
