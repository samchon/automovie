import { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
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

/** Where the zipper's tab is held, along the pouch. */
function tabAt(x: number): IArchetypePromise {
  return {
    name: `the zipper's tab is ${x} m along the pouch`,
    read: {
      type: "distance",
      from: { at: {} },
      to: { site: "thumb" },
      along: "x",
    },
    equals: x,
    within: 1e-9,
  };
}

/** The facts that make each carried container right. */
export const carrierCases: Readonly<Record<string, IArchetypeCase>> = {
  "carrier-serving-tray": {
    create: () => AutoMovieArchetypeServingTray.create(),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
    ],
  },
  "carrier-basket-under-bar": {
    create: () => AutoMovieArchetypeCarryBasket.create(),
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
        name: "a hand passes between the rim and the carrying bar",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "handle" },
          along: "y",
        },
        least: { read: { type: "dimension", id: "height" }, plus: 0.05 },
        within: 1e-9,
      },
    ],
  },
  "carrier-cargo-pod": {
    create: () => AutoMovieArchetypeCargoPod.create(),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      reaches("top", "y", "height"),
    ],
  },
  "carrier-plank-coffer": {
    create: () => AutoMovieArchetypePlankCoffer.create(),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      reaches("top", "y", "height"),
    ],
  },
  "carrier-coil-basket": {
    create: () => AutoMovieArchetypeScenicBasket.create({ kind: "coilBasket" }),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      spans("z", "depth"),
      reaches("top", "y", "height"),
    ],
  },
  "carrier-fish-basket": {
    create: () => AutoMovieArchetypeScenicBasket.create({ kind: "woodenFishBasket" }),
    promises: [RESTING, spans("x", "width"), spans("y", "height")],
  },
  "carrier-zipper-pouch-shut": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypeZipperPouch.create(),
    }),
    promises: [RESTING, tabAt(-0.09)],
  },
  "carrier-zipper-pouch-open": {
    create: () => ({
      success: true,
      value: AutoMovieArchetypeZipperPouch.create(),
    }),
    state: { zipper: 0.18 },
    promises: [tabAt(0.09)],
  },
  "carrier-squeeze-tube": {
    create: () => AutoMovieArchetypeSqueezeTube.create(),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("z", "length"),
      reaches("face", "z", "length"),
    ],
  },
};
