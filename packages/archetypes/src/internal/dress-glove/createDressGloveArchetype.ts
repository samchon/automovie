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
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { DRESS_GLOVE_UNITS } from "./DRESS_GLOVE_UNITS";

type Dimension = AutoMovieArchetypeDressGlove.Dimension;
type Affordance = AutoMovieArchetypeDressGlove.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const MATERIALS = {
  leather: { color: "#4a3426", surface: "leather" },
  knit: { color: "#5b6b7a", surface: "fabric" },
  medical: { color: "#8fb8e0", surface: "rubber" },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeDressGlove.Kind,
    { color: string; surface: AutoMovieModelMaterial }
  >
>;

/** Flat sides round each stall. */
const SIDES: number = 12;

/** Degrees the thumb stands out from the fingers. */
const THUMB: number = 30;

/**
 * A hollow glove standing on its open cuff, palm toward `+Z`, the thumb
 * lateral: `+X` for a left glove.
 */
export function createDressGloveArchetype(
  params: AutoMovieArchetypeDressGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, side, ...fixed } = params;
  const handLength = quantity("handLength");
  const palmWidth = quantity("palmWidth");
  const cuffLength = quantity("cuffLength");
  const thickness = quantity("thickness");
  const { color, surface } = MATERIALS[kind];
  const lateral: 1 | -1 = side === "left" ? 1 : -1;
  // Four fingers side by side fill the palm's width.
  const finger = scaled(0.125, palmWidth);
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
  const wall = (id: string, from: Amount, to: Amount): Node<IAutoMovieModelElement> => ({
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
    { digit: 2, x: scaled(3 * lateral, finger), length: difference(middle, finger) },
    { digit: 3, x: scaled(lateral, finger), length: middle },
    { digit: 4, x: scaled(-lateral, finger), length: difference(middle, finger) },
    { digit: 5, x: scaled(-3 * lateral, finger), length: difference(middle, scaled(3, finger)) },
  ] as const;
  // A tube with a round end, whose tip is `length` from its root.
  const stalls = [
    { digit: 1, length: scaled(0.375, handLength) },
    ...digits,
  ].flatMap(({ digit, length }): Node<IAutoMovieModelElement>[] => [
    {
      id: `digit${digit}`,
      shape: {
        type: "tube",
        segments: SIDES,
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
        latitudes: 3,
        longitudes: SIDES,
      },
      color,
      surface,
    },
  ]);
  const parts: Node<IAutoMovieModelElement>[] = [
    wall("cuff", 0, cuffLength),
    wall("palm", cuffLength, webBottom),
    // The end of the palm between the fingers.
    {
      id: "web",
      shape: {
        type: "extrusion",
        outer: chamferedSection("xy", 0, palmHalf, depthHalf, corner),
        holes: digits.map(({ x }) => [
          {
            center: { x, y: 0 },
            radii: { x: bore, y: bore },
            from: 0,
            to: 360,
            segments: SIDES,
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
          y: sum(cuffLength, scaled(0.125, handLength)),
        },
        turn: { z: -lateral * THUMB },
      },
      child: { part: "digit1" },
    },
    ...digits.map(({ digit, x }) => ({
      parent: { part: null, offset: { x, y: palmTop } },
      child: { part: `digit${digit}` },
    })),
    ...[1, 2, 3, 4, 5].map((digit) => ({
      parent: { part: `digit${digit}`, align: { y: "max" as const } },
      child: { part: `tip${digit}` },
    })),
  ];
  const tipSite = (
    id: "indexTipPull" | "middleTipPull",
    part: string,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "half",
    at: {
      part,
      align: { y: "max" },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
    grip: "precision",
    aperture: scaled(2, stall),
    length: scaled(2, stall),
  });
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "wear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: cuffLength },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "cuffOpening",
      kind: "circular-aperture",
      at: {
        part: null,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      radius: difference(depthHalf, thickness),
    },
    {
      id: "cuffPull",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { z: depthHalf },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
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
          terms: { palmDepth: 1, palmWidth: -0.25 },
          minimum: 0,
          reason: "The finger stalls stand within the palm's depth.",
        },
        {
          terms: { palmWidth: 1, palmDepth: -1 },
          minimum: 0,
          reason: "A palm is no deeper than it is wide.",
        },
        {
          terms: { palmWidth: 1, thickness: -16 },
          minimum: 0,
          reason: "A finger stall is wider than its wall.",
        },
        {
          terms: { handLength: 0.5, palmWidth: -0.5 },
          minimum: 0,
          reason: "The little finger is longer than its round end.",
        },
      ],
    },
    parts,
    connections,
    stands: true,
    sites,
    physics: { mass: quantity("mass"), material: surface, acoustic: "soft" },
  };
}
