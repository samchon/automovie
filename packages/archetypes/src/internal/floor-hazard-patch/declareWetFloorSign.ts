import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { FLOOR_HAZARD_UNITS } from "./FLOOR_HAZARD_UNITS";
import { WET_FLOOR_SIGN_BUILD } from "./WET_FLOOR_SIGN_BUILD";
import { WET_FLOOR_SIGN_COLORS } from "./WET_FLOOR_SIGN_COLORS";

type Dimension = AutoMovieArchetypeFloorHazardPatch.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const PANELS = [
  { name: "front", hinge: "frontFold", side: 1, face: "max", turn: 0 },
  { name: "back", hinge: "backFold", side: -1, face: "min", turn: 180 },
] as const;

/**
 * Two plastic panels leaning together under a cap with a carrying bar.
 *
 * Each panel swings in about the upper edge of its inner face until both lie face to
 * face, and the back one follows the front one.
 */
export function declareWetFloorSign(
  params: AutoMovieArchetypeFloorHazardPatch.ISignParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorHazardPatch.Affordance,
  Dimension
> {
  const {
    build,
    colors: chosen,
    location: _location,
    id: _id,
    kind: _kind,
    ...fixed
  } = params;
  const { bar, rod, rise, cap, capDepth, warning } = {
    ...WET_FLOOR_SIGN_BUILD,
    ...build,
  };
  const colors = { ...WET_FLOOR_SIGN_COLORS, ...chosen };
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const panel = quantity<Dimension>("panel");
  const spread = quantity<Dimension>("spread");
  const capTop: Value = difference(height, sum<Dimension>(rise, rod));
  const upperEdge: Value = difference(capTop, cap);
  const end = (side: number): Value => scaled<Dimension>(side, scaled<Dimension>(0.5, bar));
  /** Points of the warning, stated in widths of the panel. */
  const drawn = (
    points: readonly AutoMovieArchetypeFloorHazardPatch.IMark[],
  ) => points.map(({ x, y }) => ({ x: scaled(x, width), y: scaled(y, width) }));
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
          minimum: sum<never>(sum<never>(rise, rod), cap),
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
        // Folded, they lie on each other.
        poses: [[{ joint: "frontFold", at: [0] }]],
      },
    ],
    stands: true,
    parts: [
      ...PANELS.flatMap(({ name, side }): Node<IAutoMovieModelElement>[] => {
        // The panel's inner face, from its foot on the floor to where both meet.
        const foot = {
          part: null,
          offset: { z: scaled(scaled<never>(0.5, side), difference(spread, panel)) },
        } as const;
        const top = { part: null, offset: { y: upperEdge } } as const;
        const out = { x: 0, y: 0, z: side };
        return [{
          id: `panel-${name}`,
          color: colors.sign,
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
          color: colors.warning,
          shape: {
            type: "sheet",
            outline: drawn(warning.outline),
            holes: [drawn(warning.hole)],
          },
        }];
      }),
      {
        id: "cap",
        color: colors.sign,
        surface: "plastic",
        shape: {
          type: "box",
          width,
          height: cap,
          depth: scaled(capDepth, panel),
        },
      },
      ...([-1, 1] as const).map(
        (side): Node<IAutoMovieModelElement> => ({
          id: side < 0 ? "handle-post-right" : "handle-post-left",
          color: colors.sign,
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
        color: colors.sign,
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
        parent: { part: null, offset: { y: sum(upperEdge, scaled<Dimension>(0.5, cap)) } },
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
    fits: [
      // Both handle posts root at the cap's centre and meet the carrying bar's axis.
      {
        parts: ["cap", "handle-post-left", "handle-post-right"],
        depth: larger<Dimension>(scaled<Dimension>(0.5, cap), rod),
      },
      {
        parts: ["handle", "handle-post-left", "handle-post-right"],
        depth: rod,
      },
      // Both leaning panels' upper ends seat into the cap.
      { parts: ["cap", "panel-front", "panel-back"], depth: panel },
    ],
    joints: PANELS.map((
      { name, hinge, side },
    ): Node<IAutoMovieModelJoint<AutoMovieArchetypeFloorHazardPatch.Affordance>> => ({
      id: hinge,
      kind: "hinge",
      at: {
        part: null,
        offset: { y: upperEdge },
        facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
      },
      // Until the inner edge of its foot meets the middle plane.
      travel: {
        point: {
          part: `panel-${name}`,
          align: { y: "min", z: name === "front" ? "min" : "max" },
        },
        plane: {
          part: null,
          facing: { out: { x: 0, y: 0, z: side }, along: { x: 0, y: 1, z: 0 } },
        },
      },
      carries: [`panel-${name}`, `warning-${name}`],
      rides: null,
    })),
    sites: touching([
      {
        id: "signGrip",
        symmetry: "round",
        materialPart: "handle",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        aperture: scaled<Dimension>(2, rod),
        length: difference<Dimension>(bar, scaled<Dimension>(2, rod)),
      },
    ]),
    rig: { couplings: [geared<Dimension>("backFold", "frontFold")] },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "plastic",
    },
  };
}
