import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FLOOR_HAZARD_UNITS } from "./FLOOR_HAZARD_UNITS";

type Dimension = AutoMovieArchetypeFloorHazardPatch.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const YELLOW: string = "#f2c230";

/** Length of the carrying bar, a hand's breadth and more, metres: authored. */
const HANDLE: number = 0.12;

/** Radius of the bar and of the posts that hold it, metres: authored. */
const ROD: number = 0.009;

/** The bar's middle above the cap, room for the fingers, metres: authored. */
const RISE: number = 0.05;

/** Height of the cap over the panels' upper edges, metres: authored. */
const CAP: number = 0.03;

const PANELS = [
  { name: "front", sign: 0.5, face: "max", turn: 0 },
  { name: "back", sign: -0.5, face: "min", turn: 180 },
] as const;

/** Two plastic panels leaning together under a cap with a carrying bar. */
export function declareWetFloorSign(
  params: AutoMovieArchetypeFloorHazardPatch.ISignParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorHazardPatch.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const panel = quantity<Dimension>("panel");
  const spread = quantity<Dimension>("spread");
  const capTop: Value = difference(height, RISE + ROD);
  const upperEdge: Value = difference(capTop, CAP);
  const end = (side: number): number => side * (0.5 * HANDLE);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorHazard",
    name: "wet floor sign",
    draw: {
      family: "floorHazardPatch",
      units: FLOOR_HAZARD_UNITS,
      seed,
      fixed: params,
      limits: authoredLimits(FLOOR_HAZARD_UNITS, {
        width: "The panels show the warning.",
        height: "The sign stands on the floor.",
        spread: "The panels lean against each other.",
        panel: "A panel is a solid sheet.",
        mass: "Weigh the sign.",
      }),
      constraints: [
        {
          terms: { width: 1 },
          minimum: HANDLE + 2 * ROD,
          reason: "The carrying bar's posts stand on the cap.",
        },
        {
          terms: { height: 1, spread: -1 },
          minimum: RISE + ROD + CAP,
          reason: "The panels stand steeper than they spread.",
        },
        {
          terms: { spread: 1, panel: -1 },
          minimum: 0,
          reason: "The panels' feet stand apart.",
        },
      ],
    },
    stands: true,
    parts: [
      ...PANELS.flatMap(({ name, sign }): Node<IAutoMovieModelElement>[] => [
        {
          id: `panel-${name}`,
          color: YELLOW,
          surface: "plastic",
          shape: {
            type: "strut",
            section: { width, depth: panel },
            from: { part: null, offset: { z: scaled(sign, spread) } },
            to: {
              part: null,
              offset: { y: upperEdge, z: scaled(sign, panel) },
            },
          },
        },
        {
          id: `warning-${name}`,
          color: "#1d1d1d",
          shape: {
            type: "sheet",
            outline: [
              { x: scaled(-0.35, width), y: scaled(-0.25, width) },
              { x: scaled(0.35, width), y: scaled(-0.25, width) },
              { x: 0, y: scaled(0.35, width) },
            ],
            holes: [
              [
                { x: scaled(-0.24, width), y: scaled(-0.19, width) },
                { x: scaled(0.24, width), y: scaled(-0.19, width) },
                { x: 0, y: scaled(0.23, width) },
              ],
            ],
          },
        },
      ]),
      {
        id: "cap",
        color: YELLOW,
        surface: "plastic",
        shape: {
          type: "box",
          width,
          height: CAP,
          depth: scaled(4, panel),
        },
      },
      ...([-1, 1] as const).map(
        (side): Node<IAutoMovieModelElement> => ({
          id: side < 0 ? "handle-post-right" : "handle-post-left",
          color: YELLOW,
          surface: "plastic",
          shape: {
            type: "strut",
            radius: ROD,
            from: { part: "cap", offset: { x: end(side) } },
            to: {
              part: "cap",
              align: { y: "max" },
              offset: { x: end(side), y: RISE },
            },
          },
        }),
      ),
      {
        id: "handle",
        color: YELLOW,
        surface: "plastic",
        shape: {
          type: "strut",
          radius: ROD,
          round: true,
          from: {
            part: "cap",
            align: { y: "max" },
            offset: { x: end(-1), y: RISE },
          },
          to: {
            part: "cap",
            align: { y: "max" },
            offset: { x: end(1), y: RISE },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: sum(upperEdge, 0.5 * CAP) } },
        child: { part: "cap" },
      },
      ...PANELS.map(
        ({ name, face, turn }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: `panel-${name}`,
            align: { z: face },
            turn: { y: turn },
          },
          child: { part: `warning-${name}` },
        }),
      ),
    ],
    sites: [
      {
        id: "signGrip",
        kind: "handle",
        symmetry: "round",
        materialPart: "handle",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "hook",
        aperture: 2 * ROD,
        length: HANDLE - 2 * ROD,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
