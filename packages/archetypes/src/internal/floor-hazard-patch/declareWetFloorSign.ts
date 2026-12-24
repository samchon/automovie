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
import { WET_FLOOR_SIGN_BUILD } from "./WET_FLOOR_SIGN_BUILD";

type Dimension = AutoMovieArchetypeFloorHazardPatch.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const YELLOW: string = "#f2c230";

const PANELS = [
  { name: "front", side: 1, face: "max", turn: 0 },
  { name: "back", side: -1, face: "min", turn: 180 },
] as const;

/** Two plastic panels leaning together under a cap with a carrying bar. */
export function declareWetFloorSign(
  params: AutoMovieArchetypeFloorHazardPatch.ISignParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorHazardPatch.Affordance,
  Dimension
> {
  const { build, location: _location, id: _id, kind: _kind, ...fixed } = params;
  const { bar, rod, rise, cap } = { ...WET_FLOOR_SIGN_BUILD, ...build };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const panel = quantity<Dimension>("panel");
  const spread = quantity<Dimension>("spread");
  const capTop: Value = difference(height, rise + rod);
  const upperEdge: Value = difference(capTop, cap);
  const end = (side: number): number => side * (0.5 * bar);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "floorHazard",
    name: "wet floor sign",
    draw: {
      family: "floorHazardPatch",
      units: FLOOR_HAZARD_UNITS,
      seed,
      fixed,
      limits: authoredLimits(FLOOR_HAZARD_UNITS, {
        width: "The panels show the warning.",
        height: "The sign stands on the floor.",
        spread: "The panels lean against each other.",
        panel: "A panel is a solid sheet.",
        mass: "Weigh the sign.",
      }),
      // `stands` puts the lowest part on the floor, so that a relation could
      // not tell a cap below the panels' feet.
      constraints: [
        {
          terms: { height: 1 },
          minimum: rise + rod + cap,
          reason: "The cap stays over the floor.",
        },
      ],
    },
    relations: [
      // The bar's posts stand on the cap and the panels' feet apart.
      {
        type: "inside",
        things: [
          { part: "handle-post-left", end: "y-min" },
          { part: "handle-post-right", end: "y-min" },
        ],
        of: "cap",
      },
      {
        type: "apart",
        things: [{ part: "panel-front", end: "y-min" }],
        from: [{ part: "panel-back", end: "y-min" }],
      },
    ],
    stands: true,
    parts: [
      ...PANELS.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => {
        // The panel's inner face, from its foot on the floor to where both meet.
        const foot = {
          part: null,
          offset: { z: scaled(0.5 * side, difference(spread, panel)) },
        } as const;
        const top = { part: null, offset: { y: upperEdge } } as const;
        const out = { x: 0, y: 0, z: side };
        return [{
          id: `panel-${name}`,
          color: YELLOW,
          surface: "plastic",
          shape: {
            type: "strut",
            section: { width, depth: panel },
            from: {
              ...foot,
              facing: { out, along: { to: top } },
              reach: { y: scaled(0.5, panel) },
            },
            to: {
              ...top,
              facing: { out, along: { to: foot } },
              reach: { y: scaled(0.5, panel) },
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
        }];
      }),
      {
        id: "cap",
        color: YELLOW,
        surface: "plastic",
        shape: {
          type: "box",
          width,
          height: cap,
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
            radius: rod,
            from: { part: "cap", offset: { x: end(side) } },
            to: {
              part: "cap",
              align: { y: "max" },
              offset: { x: end(side), y: rise },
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
          radius: rod,
          round: true,
          from: {
            part: "cap",
            align: { y: "max" },
            offset: { x: end(-1), y: rise },
          },
          to: {
            part: "cap",
            align: { y: "max" },
            offset: { x: end(1), y: rise },
          },
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: sum(upperEdge, 0.5 * cap) } },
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
        aperture: 2 * rod,
        length: bar - 2 * rod,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
