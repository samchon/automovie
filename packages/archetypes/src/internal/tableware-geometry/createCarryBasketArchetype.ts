import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCarryBasket } from "../../models/props/container/AutoMovieArchetypeCarryBasket";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { BASKET_COLOR } from "./BASKET_COLOR";
import { BASKET_MODELS } from "./BASKET_MODELS";
import { BASKET_UNITS } from "./BASKET_UNITS";
import { declareTrayWell } from "./declareTrayWell";
import { drawTray } from "./drawTray";

type Dimension = AutoMovieArchetypeCarryBasket.Dimension;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** How far the bar folds down where its author says nothing, degrees. Estimated. */
const FOLD: number = 80;

/** The limits of the carrying bar. */
const BAR = {
  ...authoredLimits<Dimension>(BASKET_UNITS, {
    grip: "Measured carrying handle bar diameter.",
    clearance: "Measured carrying bar height above rim.",
  }),
  fold: {
    ...angleLimit<Dimension>(0, 90, "The bar folds down toward the rim."),
    open: "minimum",
  },
} as const;

const WALLS = ["wallFront", "wallBack", "wallLeft", "wallRight"] as const;

/** The bar's two posts, each beside the outer face of an end wall. */
const POSTS = [
  { id: "frontPost", wall: "wallFront", side: "max", out: 1 },
  { id: "backPost", wall: "wallBack", side: "min", out: -1 },
] as const;

/**
 * A deep basket under a carrying bar whose two posts turn on the end walls, so
 * that the bar folds down to one side.
 */
export function createCarryBasketArchetype(
  params: AutoMovieArchetypeCarryBasket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCarryBasket.Affordance,
  Dimension
> {
  const { color = BASKET_COLOR, grip: bar, clearance, fold = FOLD } = params;
  const drawn = drawTray(params, BASKET_MODELS, seed);
  const well = declareTrayWell<Dimension>(color);
  const grip = quantity<Dimension>("grip");
  const gripRadius = scaled(0.5, grip);
  /** A post's axis at some height above the rim. */
  const beside = (post: (typeof POSTS)[number], rise: Length) =>
    ({
      part: post.wall,
      align: { y: "max", z: post.side },
      offset: { y: rise, z: scaled(post.out, gripRadius) },
    }) as const;
  const top = quantity<Dimension>("clearance");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "tray",
    name: "basket",
    draw: {
      ...drawn,
      units: BASKET_UNITS,
      fixed: { ...drawn.fixed, grip: bar, clearance, fold },
      limits: { ...drawn.limits, ...BAR },
    },
    parts: [
      ...well.parts,
      ...POSTS.map((post) => ({
        id: post.id,
        shape: {
          type: "strut" as const,
          radius: gripRadius,
          // Its foot lies on the wall one diameter below the hinge.
          from: beside(post, scaled(-1, grip)),
          to: beside(post, top),
        },
        color,
      })),
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: beside(POSTS[1], top),
          to: beside(POSTS[0], top),
        },
        color,
      },
    ],
    connections: well.connections,
    // Both carrying posts end in the handle bar's axis.
    fits: [{ parts: ["handle", "frontPost", "backPost"], depth: gripRadius }],
    // Neither upright nor folded down does the bar meet the rim.
    relations: [{ type: "apart", things: ["handle"], from: WALLS }],
    joints: [
      {
        id: "fold",
        kind: "hinge",
        at: {
          part: "wallFront",
          align: { y: "max", z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: [...POSTS.map(({ id }) => id), "handle"],
        travel: quantity<Dimension>("fold"),
      },
    ],
    sites: touching([
      well.inside,
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: grip,
        length: quantity<Dimension>("depth"),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: params.material ?? "composite",
      // A stated matter brings its own sound.
      ...(params.material === undefined ? { acoustic: "plastic" as const } : {}),
    },
  };
}
