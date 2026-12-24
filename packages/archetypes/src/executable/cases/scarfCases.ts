import { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";

const { flat: FLAT, drapedOpen, singleLoop, parisKnot } = AutoMovieArchetypeScarf.REFERENCE;
const FILE = "src/executable/cases/scarfCases.ts";
const WEIGHT = FLAT.length * FLAT.width * FLAT.arealMass;

type Change = Partial<Record<AutoMovieArchetypeScarf.Dimension | "turn", number>>;

const worn = (drape: AutoMovieArchetypeScarf.IWornParams, change: Change = {}) =>
  AutoMovieArchetypeScarf.create({ ...drape, ...change });

const place = (line: number) => ({ location: { file: FILE, line, column: 3 } });

const open = (change?: Change) => worn({ ...drapedOpen, ...place(26) }, change);
const loop = (change?: Change) => worn({ ...singleLoop, ...place(27) }, change);
const knot = (change?: Change) => worn({ ...parisKnot, ...place(28) }, change);

/** A child's short scarf that ends wide apart in front; not measured. */
const OWN = {
  length: 1.1,
  width: 0.16,
  thickness: 0.003,
  arealMass: 0.3,
  neckRadius: 0.05,
  gatherDiameter: 0.035,
  tailWidth: 0.06,
  leftTailLength: 0.4,
  turn: 280,
} as const satisfies Change;

/** Its middle radius, and how far each end stands from the front, radians. */
const OWN_ROUND = OWN.neckRadius + OWN.gatherDiameter / 2;
const OWN_SIDE = (40 * Math.PI) / 180;

/** What the ends of every worn drape promise. */
const WORN_ENDS: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  spanPromise("y", "leftTailLength", ["left-tail"]),
  spanPromise("y", "rightTailLength", ["right-tail"]),
  spanPromise("x", "tailWidth", ["left-tail"]),
  spanPromise("y", "gatherDiameter", ["roll"]),
  {
    name: "the ends hang before the neck",
    read: { type: "distance", from: { site: "wear" }, to: { site: "leftTail" }, along: "z" },
    least: { read: { type: "dimension", id: "neckRadius" } },
  },
  facingPromise("wear", "y", 0),
  facingPromise("leftTail", "y", 180),
  facingPromise("rightTail", "y", 180),
];

/** The reference's drapes also weigh the same cloth. */
const WORN: readonly IArchetypePromise[] = [
  ...WORN_ENDS,
  { name: "the cloth weighs its area", read: { type: "mass" }, equals: WEIGHT },
];

/**
 * The ends begin where the roll or its knot ends, so they do not run through it.
 */
const hangsUnder = (part: "roll" | "knot"): IArchetypePromise[] =>
  ["left-tail", "right-tail"].map((tail) => ({
    name: `the ${tail} begins under the ${part}`,
    read: { type: "distance", from: { parts: [part], align: { y: "min" } }, to: { parts: [tail], align: { y: "max" } }, along: "y" },
    equals: 0,
  }));

/** The ends touch at most: the left one lies wholly past the right one. */
const endsApart = (along: "x" | "z"): IArchetypePromise => ({
  name: `the ends do not run through each other along ${along}`,
  read: { type: "distance", from: { parts: ["right-tail"], align: { [along]: "max" } }, to: { parts: ["left-tail"], align: { [along]: "min" } }, along },
  least: -1e-9,
});

/** Almost the whole neck: a chord to here meets whatever enters it. */
const NECK: number = 0.999 * singleLoop.neckRadius;

/**
 * Nothing enters the neck toward `x` and `z`, a unit direction from its middle.
 */
const neckClear = (toward: string, x: number, z: number): IArchetypePromise => ({
  name: `the wrap leaves the neck its radius toward ${toward}`,
  read: { type: "crossings", from: { site: "wear" }, to: { site: "wear", offset: { x: x * NECK, z: z * NECK } } },
  equals: 0,
});

/** The middle of the closed roll's first flat, 7.5 degrees from `+X`. */
const FLAT_SIDE = neckClear("the middle of a flat", 0.991445, 0.130526);

const scarf = (changes: { width?: number; thickness?: number } = {}) =>
  AutoMovieArchetypeScarf.create({
    location: {
      file: FILE,
      line: 11,
      column: 3,
    },
    ...FLAT,
    ...changes,
  });

/** What the woven scarf promises, flat and in each worn drape. */
export const scarfCases: Readonly<Record<string, IArchetypeCase>> = {
  "scarf-flat": {
    create: () => scarf(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["panel"]),
      spanPromise("x", "width", ["panel"]),
      {
        name: "the cloth weighs its area",
        read: { type: "mass" },
        equals: WEIGHT,
      },
      facingPromise("wear", "y", 180),
      facingPromise("leftTail", "z", 0),
      facingPromise("rightTail", "z", 180),
    ],
  },
  "scarf-draped-open": {
    create: () => open(),
    promises: [
      ...WORN,
      {
        name: "the left end hangs on the wearer's left of the right one",
        read: { type: "distance", from: { site: "rightTail" }, to: { site: "leftTail" }, along: "x" },
        least: { read: { type: "dimension", id: "tailWidth" } },
      },
      ...hangsUnder("roll"),
      endsApart("x"),
      // The open roll's flats are 12.5 degrees; one is centred 6.25 past the nape.
      neckClear("the middle of a flat", 0.108867, -0.994056),
    ],
  },
  "scarf-of-an-own-size-draped-open": {
    create: () => open(OWN),
    promises: [
      ...WORN_ENDS,
      ...hangsUnder("roll"),
      {
        name: "what goes round the neck and hangs on the left is missing on the right",
        read: { type: "dimension", id: "rightTailLength" },
        equals: OWN.length - OWN.leftTailLength - (OWN_ROUND * OWN.turn * Math.PI) / 180,
        within: 1e-9,
      },
      ...placedAt("leftRoot", { x: OWN_ROUND * Math.sin(OWN_SIDE), z: OWN_ROUND * Math.cos(OWN_SIDE) }),
      ...placedAt("rightRoot", { x: -OWN_ROUND * Math.sin(OWN_SIDE), z: OWN_ROUND * Math.cos(OWN_SIDE) }),
    ],
  },
  "scarf-wrapped-once-more": {
    create: () => loop({ length: 2.2, turn: 1020 }),
    promises: [...WORN_ENDS, ...hangsUnder("roll"), endsApart("x"), FLAT_SIDE],
  },
  "scarf-single-loop": {
    create: () => loop(),
    promises: [...WORN, facingPromise("neckFront", "z", 0), ...hangsUnder("roll"), endsApart("x"), FLAT_SIDE],
  },
  "scarf-paris-knot": {
    create: () => knot(),
    promises: [
      ...WORN,
      spanPromise("y", "knotSize", ["knot"]),
      facingPromise("knot", "z", 0),
      {
        name: "the left end hangs before the right one",
        read: { type: "distance", from: { site: "rightTail" }, to: { site: "leftTail" }, along: "z" },
        least: 0.001,
      },
      ...hangsUnder("knot"),
      endsApart("z"),
      FLAT_SIDE,
      neckClear("the knot", 0, 1),
    ],
  },
  ...refusalCases(open, {
    "scarf-open-tails-too-wide": [{ tailWidth: 0.12 }, "right-tail"],
    "scarf-open-but-closed-in-front": [{ turn: 355 }, "right-tail"],
  }),
  ...refusalCases(loop, {
    "scarf-loop-too-short": [{ length: 1.2 }, "What the neck and the left end leave hangs below the roll."],
    "scarf-tail-wider-than-cloth": [{ tailWidth: 0.3 }, "A tail is the cloth's width or folded narrower."],
  }),
  ...refusalCases(knot, {
    "scarf-knot-inside-its-roll": [{ knotSize: 0.05 }, "The knot closes round the roll."],
    "scarf-knot-all-corner": [{ knotCut: 0.04 }, "The knot keeps a face between its corners."],
  }),
  ...refusalCases(scarf, {
    "scarf-wider-than-long": [{ width: 1.2 }, "A scarf is a long strip."],
    "scarf-as-thick-as-wide": [{ thickness: 0.08 }, "The strip is wider than it is thick."],
  }),
};
