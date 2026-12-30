import type {
  AutoMovieModelMaterial,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { DRESS_GLOVE_BUILD } from "./DRESS_GLOVE_BUILD";
import { DRESS_GLOVE_COLORS } from "./DRESS_GLOVE_COLORS";
import { DRESS_GLOVE_UNITS } from "./DRESS_GLOVE_UNITS";

type Dimension = AutoMovieArchetypeDressGlove.Dimension;
type Affordance = AutoMovieArchetypeDressGlove.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const SURFACES = {
  leather: "leather",
  knit: "fabric",
  medical: "rubber",
} as const satisfies Readonly<
  Record<AutoMovieArchetypeDressGlove.Kind, AutoMovieModelMaterial>
>;

/** Half of one finger, a share of the palm that four of them fill side by side. */
const FINGER = quotient<never>(1, 8);

/**
 * A hollow glove standing on its open cuff, palm toward `+Z`, the thumb
 * lateral: `-X` for a left glove.
 */
export function createDressGloveArchetype(
  params: AutoMovieArchetypeDressGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind,
    location,
    id,
    side,
    color = DRESS_GLOVE_COLORS[kind],
    build: made,
    sheet,
    ...fixed
  } = params;
  const { short, thumb } = { ...DRESS_GLOVE_BUILD, ...made };
  const handLength = quantity("handLength");
  const palmWidth = quantity("palmWidth");
  const cuffLength = quantity("cuffLength");
  const thickness = quantity("thickness");
  const surface = SURFACES[kind];
  const lateral: 1 | -1 = side === "left" ? -1 : 1;
  const finger = scaled(FINGER, palmWidth);
  const palmHalf = scaled(0.5, palmWidth);
  // The hand's thickness, and the wrist's, go in front to back.
  const depthHalf = scaled(0.5, quantity("palmDepth"));
  const stall = difference(finger, scaled(0.5, thickness));
  const bore = difference(stall, thickness);
  const palmTop = sum(cuffLength, scaled(0.5, handLength));
  const webBottom = difference(palmTop, thickness);
  const middle = scaled(0.5, handLength);
  // Half a finger off each corner leaves room for the round stalls beside it.
  const corner = scaled(0.5, finger);
  const outer = (y: Amount) =>
    chamferedSection("xz", y, palmHalf, depthHalf, corner);
  const inner = (y: Amount) =>
    chamferedSection(
      "xz",
      y,
      difference(palmHalf, thickness),
      difference(depthHalf, thickness),
      corner,
    );
  const wall = (
    id: string,
    from: Amount,
    to: Amount,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "loft",
      closed: true,
      outer: [outer(from), outer(to)],
      inner: [inner(from), inner(to)],
    },
    color,
    surface,
  });
  const digits = [
    { digit: 2, across: 3, less: short.index },
    { digit: 3, across: 1, less: short.middle },
    { digit: 4, across: -1, less: short.ring },
    { digit: 5, across: -3, less: short.little },
  ].map(({ digit, across, less }) => ({
    digit,
    x: scaled(scaled<never>(across, lateral), finger),
    length: difference(middle, scaled(less, finger)),
  }));
  const fingers = [
    { digit: 1, length: scaled(thumb.length, handLength) },
    ...digits,
  ];
  // Tubes with a round end, whose tip is their whole length from the root.
  const stalls = fingers.flatMap(
    ({ digit, length }): Node<IAutoMovieModelElement>[] => [
      {
        id: `digit${digit}`,
        ...sheetOf(sheet, "y", ["wear"], { carries: [`tip${digit}`] }),
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: stall, inner: bore },
            { y: difference(length, stall), outer: stall, inner: bore },
          ],
        },
        color,
        surface,
      },
      {
        id: `tip${digit}`,
        shape: {
          type: "dome",
          radii: { x: stall, y: stall, z: stall },
          wall: thickness,
          latitude: { from: 0, to: 90 },
        },
        color,
        surface,
      },
    ],
  );
  const parts: Node<IAutoMovieModelElement>[] = [
    wall("cuff", 0, cuffLength),
    { ...wall("palm", cuffLength, webBottom), ...sheetOf(sheet, "y", ["wear"]) },
    // The end of the palm between the fingers.
    {
      id: "web",
      shape: {
        type: "extrusion",
        outer: chamferedSection("xy", 0, palmHalf, depthHalf, corner).map((
          { x, y },
        ) => ({ x, y })),
        holes: digits.map(({ x }) => [
          {
            center: { x, y: 0 },
            radii: { x: bore, y: bore },
            from: 0,
            to: 360,
          },
        ]),
        depth: thickness,
      },
      color,
      surface,
    },
    ...stalls,
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    {
      parent: {
        part: null,
        offset: { y: difference(palmTop, scaled(0.5, thickness)) },
        turn: { x: 90 },
      },
      child: { part: "web" },
    },
    // The thumb's root lies in the edge of the palm.
    {
      parent: {
        part: null,
        offset: {
          x: scaled(lateral, difference(palmHalf, stall)),
          y: sum(cuffLength, scaled(thumb.root, handLength)),
        },
        turn: { z: scaled<never>(-lateral, thumb.angle) },
      },
      child: { part: "digit1" },
    },
    ...digits.map(({ digit, x }) => ({
      parent: { part: null, offset: { x, y: palmTop } },
      child: { part: `digit${digit}` },
    })),
    ...fingers.map(({ digit }) => ({
      parent: { part: `digit${digit}`, align: { y: "max" as const } },
      child: { part: `tip${digit}` },
    })),
  ];
  const tipSite = (
    id: "indexTipPull" | "middleTipPull",
    part: string,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    symmetry: "half",
    at: {
      part,
      align: { y: "max" },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
    aperture: scaled(2, stall),
    length: scaled(2, stall),
  });
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "wear",
      at: {
        part: null,
        offset: { y: cuffLength },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "cuffMouth",
      at: {
        part: null,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      radius: difference(depthHalf, thickness),
    },
    {
      id: "cuffPull",
      symmetry: "half",
      at: {
        part: null,
        offset: { z: depthHalf },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: thickness,
      length: palmHalf,
    },
    tipSite("indexTipPull", "tip2"),
    tipSite("middleTipPull", "tip3"),
  ];
  return {
    type: "model",
    location,
    id: id ?? "dressGlove",
    name: "glove",
    draw: {
      family: "dressGlove",
      units: DRESS_GLOVE_UNITS,
      seed,
      fixed,
      limits: authoredLimits(DRESS_GLOVE_UNITS, {
        handLength: "A glove covers a hand's length.",
        palmWidth: "A glove covers a palm's width.",
        palmDepth: "A glove covers a hand's thickness.",
        cuffLength: "A cuff has a length.",
        thickness: "A glove wall has a thickness.",
        mass: "A weighed glove.",
      }),
      constraints: [
        {
          terms: { palmDepth: 1, palmWidth: scaled<never>(-2, FINGER) },
          minimum: 0,
          reason: "The finger stalls stand within the palm's depth.",
        },
        // A stall is half a finger less half a wall, and its wall comes off that.
        {
          terms: { palmWidth: FINGER, thickness: -1.5 },
          minimum: 0,
          reason: "A finger stall is wider than its wall.",
        },
        {
          terms: {
            handLength: 0.5,
            palmWidth: difference<never>(
              scaled<never>(-1, FINGER),
              scaled(FINGER, larger(larger(short.index, short.middle), larger(short.ring, short.little))),
            ),
            thickness: 0.5,
          },
          minimum: 0,
          reason: "The little finger is longer than its round end.",
        },
      ],
    },
    parts,
    connections,
    fits: fingers.map(({ digit }) => ({
      parts: [digit === 1 ? "palm" : "web", `digit${digit}`],
      depth: thickness,
    })),
    stands: true,
    sites: touching(sites),
    physics: { mass: quantity("mass"), material: surface, acoustic: "soft" },
  };
}
