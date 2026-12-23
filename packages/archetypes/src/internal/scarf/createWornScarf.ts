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
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SCARF_TURNS } from "./SCARF_TURNS";
import { SCARF_UNITS } from "./SCARF_UNITS";

type Dimension = AutoMovieArchetypeScarf.Dimension;
type Affordance = AutoMovieArchetypeScarf.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const LOOK = { color: "#a33a3a", surface: "fabric" } as const;

/** Degrees the open scarf's roll ends short of the front on either side. */
const OPENING: number = 30;

/** Where such an end stands, as shares of the roll's radius: sin and cos of it. */
const END = { x: 0.5, z: 0.8660254037844386 } as const;

/**
 * The roll's section, eight corners round its centre as shares of half its
 * thickness: an authored octagon as wide and high as the roll.
 */
const SECTION = [
  { x: 1, y: -0.4 },
  { x: 1, y: 0.4 },
  { x: 0.4, y: 1 },
  { x: -0.4, y: 1 },
  { x: -1, y: 0.4 },
  { x: -1, y: -0.4 },
  { x: -0.4, y: -1 },
  { x: 0.4, y: -1 },
] as const;

/**
 * A scarf as it lies round a neck: one gathered roll with both ends hanging in
 * front of it, the wearer facing `+Z` and the left end toward `+X`.
 */
export function createWornScarf(
  params: AutoMovieArchetypeScarf.IWornParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { drape, location, id, ...fixed } = params;
  const open: boolean = drape === "drapedOpen";
  const knotted: boolean = drape === "parisKnot";
  const width = quantity("width");
  const tailWidth = quantity("tailWidth");
  const knotSize = quantity("knotSize");
  const roll = scaled(0.5, quantity("gatherDiameter"));
  const round = sum(quantity("neckRadius"), roll);
  // Folding the cloth to the tail's width keeps its section.
  const tailDepth: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "/",
    left: { operator: "*", left: width, right: quantity("thickness") },
    right: tailWidth,
  };
  const half = scaled(0.5, knotSize);
  // The knot's back is as far from the middle as the roll's inside, so neither
  // enters the neck.
  const front: Amount = open
    ? scaled(END.z, round)
    : knotted
      ? sum(quantity("neckRadius"), half)
      : round;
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
    } satisfies Node<IAutoMovieModelElement>,
    connection: {
      parent: {
        part: null,
        offset: knotted
          ? { y: under, z: sum(front, scaled(0.5 * sign, tailDepth)) }
          : {
              x: open
                ? scaled(sign * END.x, round)
                : scaled(0.5 * sign, tailWidth),
              y: under,
              z: front,
            },
      },
      child: { part: `${side}-tail`, align: { y: "max" } },
    } satisfies Node<IAutoMovieModelConnection>,
    site: {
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
    } satisfies Node<IAutoMovieModelSite<Affordance>>,
  });
  const tails = [tail("left", 1), tail("right", -1)];
  const level = (y: Amount) =>
    chamferedSection("xz", y, half, half, scaled(0.125, knotSize));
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
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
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
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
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
      limits: authoredLimits(SCARF_UNITS, {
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
      laws: {
        rightTailLength: difference(
          difference(
            quantity("length"),
            scaled(2 * Math.PI * SCARF_TURNS[drape], round),
          ),
          quantity("leftTailLength"),
        ),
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
        ...(open
          ? [
              {
                terms: { neckRadius: 1, gatherDiameter: 0.5, tailWidth: -1 },
                minimum: 0,
                reason: "The open tails hang side by side.",
              },
            ]
          : []),
        ...(knotted
          ? [
              {
                terms: { knotSize: 1, gatherDiameter: -1 },
                minimum: 0,
                reason: "The knot closes round the roll.",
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
          ...(open ? { arc: { from: 90 + OPENING, to: 450 - OPENING } } : {}),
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
    stands: true,
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "roll",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      ...tails.map(({ site }) => site),
      ...gathers,
    ],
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
