import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SCARF_LOOK } from "./SCARF_LOOK";
import { SCARF_TURNS } from "./SCARF_TURNS";
import { scarfDraw } from "./scarfDraw";
import { rollSection } from "./rollSection";

type Dimension = AutoMovieArchetypeScarf.Dimension;
type Affordance = AutoMovieArchetypeScarf.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** A frame that looks out of the front of the neck. */
const FORWARD = { x: 0, y: 0, z: 1 } as const;

/**
 * A scarf as it lies round a neck: one gathered roll with both ends hanging in
 * front of it, the wearer facing `+Z` and the left end toward `+X`.
 *
 * The compiler measures how much of the cloth goes round the neck along the
 * middle of the roll, and what is left hangs as the right end.
 *
 * The roll keeps its form, as gathered cloth does. The scarf that hands put on is
 * the flat one with its measured cloth.
 */
export function createWornScarf(
  params: AutoMovieArchetypeScarf.IWornParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    drape,
    location,
    id,
    sheet,
    color = SCARF_LOOK.color,
    turn = SCARF_TURNS[drape],
    ...fixed
  } = params;
  const look = { ...SCARF_LOOK, color };
  const open: boolean = drape === "drapedOpen";
  const knotted: boolean = drape === "parisKnot";
  const width = quantity("width");
  const tailWidth = quantity("tailWidth");
  const knotSize = quantity("knotSize");
  const roll = scaled(0.5, quantity("gatherDiameter"));
  const round = quantity("wrapRadius");
  /** Degrees an open roll ends short of the front on either side. */
  const opening = difference<never>(180, scaled<never>(0.5, turn));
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
      ...look,
      ...sheetOf(sheet, "y", [`${side}Root`]),
    } satisfies Node<IAutoMovieModelElement>,
    // An open scarf's end hangs from the end of its roll and still faces ahead.
    connection: {
      parent: open
        ? { part: null, turn: { y: scaled<never>(sign, opening) }, reach: { y: under, z: round } }
        : {
            part: null,
            offset: knotted
              ? { y: under, z: sum(front, scaled(scaled<never>(0.5, sign), tailDepth)) }
              : { x: scaled(scaled<never>(0.5, sign), tailWidth), y: under, z: front },
          },
      child: {
        part: `${side}-tail`,
        align: { y: "max" },
        ...(open ? { turn: { y: scaled<never>(sign, opening) } } : {}),
      },
    } satisfies Node<IAutoMovieModelConnection>,
    sites: [
      {
        id: `${side}Tail`,
        symmetry: "half",
        at: {
          part: `${side}-tail`,
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: tailDepth,
      },
      {
        id: `${side}Root`,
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
          symmetry: "half",
          at: {
            part: "knot",
            align: { z: "max" },
            axes: "model",
            facing: { out: FORWARD, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: knotSize,
          length: knotSize,
        },
      ]
    : open
      ? []
      : [
          {
            id: "neckFront",
            symmetry: "half",
            at: {
              part: "roll",
              align: { z: "max" },
              axes: "model",
              facing: { out: FORWARD, along: { x: 1, y: 0, z: 0 } },
            },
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
      ...scarfDraw(knotted, turn),
      seed,
      fixed,
    },
    parts: [
      {
        id: "roll",
        shape: {
          type: "ring",
          profile: [rollSection<Dimension>(round, roll)],
          segments: 24,
          // The flats, not the corners between them, leave the neck its radius.
          radii: "face",
          // The front, +Z, is a quarter turn from +X.
          ...(open ? { arc: { from: sum<never>(90, opening), to: difference<never>(450, opening) } } : {}),
        },
        ...look,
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
              ...look,
            },
          ]
        : []),
    ],
    // The knot closes round the roll.
    fits: knotted ? [{ parts: ["roll", "knot"], depth: half }] : [],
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
