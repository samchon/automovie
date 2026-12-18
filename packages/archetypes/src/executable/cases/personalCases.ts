import { AutoMovieArchetypeClipboard } from "../../models/props/equipment/AutoMovieArchetypeClipboard";
import { AutoMovieArchetypeFingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import { AutoMovieArchetypeLipstick } from "../../models/props/equipment/AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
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

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** Two parts meet face to face along one axis. */
function meets(
  lower: string,
  upper: string,
  along: "y" | "z" = "y",
): IArchetypePromise {
  return {
    name: `the ${upper} sits on the ${lower}`,
    read: {
      type: "distance",
      from: { parts: [lower], align: { [along]: "max" } },
      to: { parts: [upper], align: { [along]: "min" } },
      along,
    },
    equals: 0,
    within: 1e-9,
  };
}

/** The facts that make each worn or carried personal thing right. */
export const personalCases: Readonly<Record<string, IArchetypeCase>> = {
  "personal-watch": {
    create: () => AutoMovieArchetypeWatch.create(),
    promises: [
      RESTING,
      spans("z", "depth", ["strap"]),
      spans("x", "width", ["case"]),
      spans("y", "height", ["case"]),
      meets("strap", "case"),
    ],
  },
  "personal-spectacles": {
    create: () => AutoMovieArchetypeSpectacles.create(),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "height"),
      {
        name: "the temples run back its depth from the front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftTemple", "rightTemple"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" }, times: -1 },
        within: 1e-9,
      },
    ],
  },
  "personal-finger-ring": {
    create: () => AutoMovieArchetypeFingerRing.create({ wire: 0.002 }),
    promises: [
      {
        // The band is faceted, so the law is read on the wire's centreline.
        name: "the wire lies half its thickness outside the finger's round",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hold" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "circumference" },
          times: 1 / (2 * Math.PI),
          plus: 0.001,
        },
        within: 1e-9,
      },
    ],
  },
  "personal-medal": {
    create: () => AutoMovieArchetypeMedal.create(),
    promises: [
      spans("y", "ribbon", ["ribbon"]),
      spans("x", "diameter", ["disc"]),
      meets("disc", "ribbon"),
      {
        name: "the ribbon hangs from the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["ribbon"], align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-clipboard": {
    create: () => AutoMovieArchetypeClipboard.create(),
    promises: [
      RESTING,
      spans("x", "width"),
      spans("y", "thickness"),
      spans("z", "length"),
      {
        name: "the grip is at the near edge",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "personal-lipstick": {
    create: () => AutoMovieArchetypeLipstick.create(),
    promises: [RESTING, spans("x", "width"), spans("z", "length")],
  },
  "personal-necklace": {
    create: () => AutoMovieArchetypeNecklace.create(),
    promises: [
      {
        name: "the pendant hangs on the midline at the loop's front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "front" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the chain's thread runs on its drawn breadth",
        // The faceted thread lies within its radius of the centreline, and the
        // pendant is narrower than the loop.
        read: { type: "extent", along: "x" },
        least: { read: { type: "dimension", id: "breadth" } },
        most: { read: { type: "dimension", id: "breadth" }, plus: 0.003 },
        within: 1e-9,
      },
    ],
  },
  "personal-palette": {
    create: () => AutoMovieArchetypePalette.create({ kind: "palette" }),
    promises: [
      spans("x", "width"),
      spans("z", "depth"),
      {
        name: "the thumb holds the board 4 cm in from its edge",
        read: {
          type: "distance",
          from: { parts: null, align: { x: "min" } },
          to: { site: "hold" },
          along: "x",
        },
        equals: 0.04,
        within: 1e-9,
      },
    ],
  },
  "personal-sewing-cloth": {
    create: () => AutoMovieArchetypePalette.create({ kind: "cloth" }),
    promises: [spans("x", "width"), spans("z", "depth")],
  },
  "personal-ceremonial-ribbon": {
    create: () => AutoMovieArchetypePalette.create({ kind: "ribbon" }),
    promises: [spans("x", "width"), spans("z", "depth")],
  },
};
