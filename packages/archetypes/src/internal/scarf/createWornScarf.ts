import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SCARF_TURNS } from "./SCARF_TURNS";
import { SCARF_UNITS } from "./SCARF_UNITS";

type Dimension = AutoMovieArchetypeScarf.Dimension;
type Affordance = AutoMovieArchetypeScarf.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const LOOK = { color: "#a33a3a", surface: "fabric" } as const;

/** Half a side of a regular octagon over the distance from its middle to it. */
const SIDE: number = Math.SQRT2 - 1;

/** The eight flats a round roll is drawn with, as shares of half its thickness. */
const SECTION = [
  { x: 1, y: -SIDE },
  { x: 1, y: SIDE },
  { x: SIDE, y: 1 },
  { x: -SIDE, y: 1 },
  { x: -1, y: SIDE },
  { x: -1, y: -SIDE },
  { x: -SIDE, y: -1 },
  { x: SIDE, y: -1 },
] as const;

/** A frame that looks out of the front of the neck. */
const FORWARD = { x: 0, y: 0, z: 1 } as const;

/**
 * A scarf as it lies round a neck: one gathered roll with both ends hanging in
 * front of it, the wearer facing `+Z` and the left end toward `+X`.
 *
 * The compiler measures how much of the cloth goes round the neck along the
 * middle of the roll, and what is left hangs as the right end.
 *
 * @todo The roll is stiff and drawn in its place. When the engine lays a limp
 *   strip round a body and ties it, the flat scarf alone serves: it is put on,
 *   tied and taken off, and this layout goes.
 */
export function createWornScarf(
  params: AutoMovieArchetypeScarf.IWornParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { drape, location, id, sheet, turn = SCARF_TURNS[drape], ...fixed } = params;
  const open: boolean = drape === "drapedOpen";
  const knotted: boolean = drape === "parisKnot";
  const width = quantity("width");
  const tailWidth = quantity("tailWidth");
  const knotSize = quantity("knotSize");
  const roll = scaled(0.5, quantity("gatherDiameter"));
  const round = quantity("wrapRadius");
  /** Degrees an open roll ends short of the front on either side. */
  const opening = 180 - turn / 2;
  // Folding the cloth to the tail's width keeps its section.
  const tailDepth: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "/",
    left: { operator: "*", left: width, right: quantity("thickness") },
    right: tailWidth,
  };
  const half = scaled(0.5, knotSize);
  // The knot's back is as far from the middle as the roll's inside, so neither
  // enters the neck.
  const front: Amount = knotted ? sum(quantity("neckRadius"), half) : round;
  // The ends come out from under the roll, or from under the knot round it.
  const under = scaled(-1, knotted ? half : roll);
  // The knot holds one tail behind the other; else they hang side by side.
  const tail = (side: "left" | "right", sign: 1 | -1) => ({
    part: {
      id: `${side}-tail`,
      shape: {
        type: "box",
        width: tailWidth,
        height: quantity(`${side}TailLength`),
        depth: tailDepth,
      },
      ...LOOK,
      ...sheetOf(sheet, "y", [`${side}Root`]),
    } satisfies Node<IAutoMovieModelElement>,
    // An open scarf's end hangs from the end of its roll and still faces ahead.
    connection: {
      parent: open
        ? { part: null, turn: { y: sign * opening }, reach: { y: under, z: round } }
        : {
            part: null,
            offset: knotted
              ? { y: under, z: sum(front, scaled(0.5 * sign, tailDepth)) }
              : { x: scaled(0.5 * sign, tailWidth), y: under, z: front },
          },
      child: {
        part: `${side}-tail`,
        align: { y: "max" },
        ...(open ? { turn: { y: sign * opening } } : {}),
      },
    } satisfies Node<IAutoMovieModelConnection>,
    sites: [
      {
        id: `${side}Tail`,
        kind: "handle",
        symmetry: "half",
        at: {
          part: `${side}-tail`,
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: tailDepth,
      },
      {
        id: `${side}Root`,
        kind: "socket",
        at: {
          part: `${side}-tail`,
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ] satisfies Node<IAutoMovieModelSite<Affordance>>[],
  });
  const tails = [tail("left", 1), tail("right", -1)];
  const level = (y: Amount) =>
    chamferedSection("xz", y, half, half, quantity("knotCut"));
  const gathers: Node<IAutoMovieModelSite<Affordance>>[] = knotted
    ? [
        {
          id: "knot",
          kind: "handle",
          symmetry: "half",
          at: {
            part: "knot",
            align: { z: "max" },
            axes: "model",
            facing: { out: FORWARD, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "precision",
          aperture: knotSize,
          length: knotSize,
        },
      ]
    : open
      ? []
      : [
          {
            id: "neckFront",
            kind: "handle",
            symmetry: "half",
            at: {
              part: "roll",
              align: { z: "max" },
              axes: "model",
              facing: { out: FORWARD, along: { x: 1, y: 0, z: 0 } },
            },
            grip: "precision",
            aperture: quantity("gatherDiameter"),
            length: tailWidth,
          },
        ];
  return {
    type: "model",
    location,
    id: id ?? "scarf",
    name: "scarf",
    draw: {
      family: "scarf",
      units: SCARF_UNITS,
      seed,
      fixed,
      limits: {
        ...authoredLimits(SCARF_UNITS, {
          length: "A scarf has a length.",
          width: "A scarf has a width.",
          thickness: "The weave has a thickness.",
          arealMass: "The cloth has a weight.",
          neckRadius: "The roll goes round a neck.",
          gatherDiameter: "Gathered cloth has a thickness.",
          tailWidth: "A folded tail has a width.",
          leftTailLength: "The left end hangs down.",
          ...(knotted ? { knotSize: "A knot has a size." } : {}),
        }),
        ...statedLimits<Dimension>(fixed, SCARF_UNITS, { knotCut: "A knot has round corners." }),
      },
      laws: {
        wrapRadius: sum(quantity("neckRadius"), roll),
        wound: {
          type: "run-length",
          straights: [],
          arcs: [{ radius: "wrapRadius", sweep: turn }],
        },
        rightTailLength: difference(
          difference(quantity("length"), quantity("wound")),
          quantity("leftTailLength"),
        ),
        ...(knotted
          ? openLaws<Dimension>(fixed, { knotCut: scaled(0.125, knotSize) })
          : {}),
      },
      constraints: [
        {
          terms: { rightTailLength: 1, thickness: -1 },
          minimum: 0,
          reason: "What the neck and the left end leave hangs below the roll.",
        },
        {
          terms: { width: 1, tailWidth: -1 },
          minimum: 0,
          reason: "A tail is the cloth's width or folded narrower.",
        },
        ...(knotted
          ? [
              {
                terms: { knotSize: 1, gatherDiameter: -1 },
                minimum: 0,
                reason: "The knot closes round the roll.",
              },
              {
                terms: { knotSize: 0.5, knotCut: -1 },
                minimum: 0,
                reason: "The knot keeps a face between its corners.",
              },
            ]
          : []),
      ],
    },
    parts: [
      {
        id: "roll",
        shape: {
          type: "ring",
          profile: SECTION.map(({ x, y }) => ({
            x: sum(round, scaled(x, roll)),
            y: scaled(y, roll),
          })),
          segments: 24,
          // The flats, not the corners between them, leave the neck its radius.
          radii: "face",
          // The front, +Z, is a quarter turn from +X.
          ...(open ? { arc: { from: 90 + opening, to: 450 - opening } } : {}),
        },
        ...LOOK,
      },
      ...tails.map(({ part }) => part),
      ...(knotted
        ? [
            {
              id: "knot",
              shape: {
                type: "loft" as const,
                outer: [level(scaled(-1, half)), level(half)],
              },
              ...LOOK,
            },
          ]
        : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "roll" } },
      ...tails.map(({ connection }) => connection),
      ...(knotted
        ? [
            {
              parent: { part: null, offset: { z: front } },
              child: { part: "knot" },
            },
          ]
        : []),
    ],
    relations: [
      { type: "apart", things: ["left-tail"], from: ["right-tail"] },
      {
        type: "apart",
        things: ["left-tail", "right-tail"],
        from: ["roll", ...(knotted ? ["knot"] : [])],
      },
    ],
    stands: true,
    sites: touching([
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "roll",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      ...tails.flatMap(({ sites }) => sites),
      ...gathers,
    ]),
    physics: {
      mass: {
        operator: "*",
        left: { operator: "*", left: quantity("length"), right: width },
        right: quantity("arealMass"),
      },
      material: "fabric",
      acoustic: "soft",
    },
  };
}
