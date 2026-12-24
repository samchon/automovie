import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBattleRope } from "../../models/gym/AutoMovieArchetypeBattleRope";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { BATTLE_ROPE_UNITS } from "./BATTLE_ROPE_UNITS";
import { declareSwivel } from "./declareSwivel";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * One rope round an anchor, its two halves lying on the floor toward `-Z` with a
 * handle at each end.
 */
export function createBattleRope(
  params: AutoMovieArchetypeBattleRope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.battleRope, ...params.colors };
  const height = quantity<Dimension>("height");
  const reach = quantity<Dimension>("reach");
  const hand = quantity<Dimension>("hand");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  const level = scaled(0.5, handleDiameter);
  const round = scaled(0.5, quantity<Dimension>("post"));
  const apart = scaled(0.5, quantity<Dimension>("spread"));
  const front = scaled(-1, reach);
  const sides = [
    {
      name: "left",
      side: 1,
      draw: "leftDraw",
      grip: "leftGrip",
      swing: "leftSwing",
      aim: "leftAim",
      twist: "leftTwist",
    },
    {
      name: "right",
      side: -1,
      draw: "rightDraw",
      grip: "rightGrip",
      swing: "rightSwing",
      aim: "rightAim",
      twist: "rightTwist",
    },
  ] as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "battleRope",
    name: "battle rope",
    draw: {
      family: "battleRope",
      units: BATTLE_ROPE_UNITS,
      seed,
      fixed: {
        length: params.length, diameter: params.diameter, mass: params.mass, height: params.height,
        post: params.post, spread: params.spread, slack: params.slack,
        hand: params.hand, handleDiameter: params.handleDiameter,
      },
      limits: {
        ...authoredLimits<Dimension>(BATTLE_ROPE_UNITS, {
          length: "The rope has two ends.",
          diameter: "The rope is round.",
          mass: "The rope is weighed.",
          height: "The rope goes round its anchor over the floor.",
          post: "The rope goes round something.",
          slack: "The rope waves only while it is slack.",
          hand: "A hand closes on the handle.",
        }),
        spread: {
          ...authoredLimit<Dimension>("m", "The two handles lie apart."),
          minimum: "post", open: undefined,
        },
        handleDiameter: {
          ...authoredLimit<Dimension>("m", "The handle is the rope's end in a sleeve."),
          minimum: "diameter", open: undefined,
        },
      },
      laws: {
        half: scaled(0.5, quantity<Dimension>("length")),
        reach: difference(difference(quantity<Dimension>("half"), hand), quantity<Dimension>("slack")),
        aside: difference(apart, round),
        fall: difference(height, level),
        taut: { type: "distance", offsets: ["aside", "fall", "reach"] },
        pay: difference(difference(quantity<Dimension>("half"), hand), quantity<Dimension>("taut")),
        gather: difference(reach, hand),
      },
      constraints: [
        { terms: { diameter: 0.5, height: -1 }, maximum: 0, reason: "The rope lies on the floor at its anchor or over it." },
        { terms: { handleDiameter: 0.5, height: -1 }, maximum: 0, reason: "The anchor is no lower than the handles." },
        { terms: { handleDiameter: 1, spread: -1 }, maximum: 0, reason: "The two handles lie clear of each other." },
        { terms: { hand: 1, reach: -1 }, maximum: 0, reason: "The handles lie before the anchor." },
        { terms: { taut: 1, hand: 1, half: -1 }, maximum: 0, reason: "Each half reaches its handle from the anchor." },
      ],
    },
    parts: [
      {
        id: "bight", color: colors.rope,
        shape: {
          type: "strut", radius,
          from: { part: null, offset: { x: scaled(-1, round), y: height } },
          to: { part: null, offset: { x: round, y: height } },
        },
      },
      ...sides.map(({ name, side }): Node<IAutoMovieModelElement> => ({
        id: `handle-${name}`, color: colors.handles, surface: "rubber",
        shape: {
          type: "strut", radius: level,
          from: { part: null, offset: { x: scaled(side, apart), y: level, z: front } },
          to: { part: null, offset: { x: scaled(side, apart), y: level, z: difference(front, hand) } },
        },
      })),
    ],
    joints: sides.flatMap((
      { name, side, draw, ...turns },
    ): Node<IAutoMovieModelJoint<Affordance>>[] => [
      ...declareSwivel<Affordance>(turns, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, null).map(
        ({ facing, ...hinge }): Node<IAutoMovieModelJoint<Affordance>> => ({
          ...hinge, kind: "hinge",
          at: { part: null, offset: { x: scaled(side, round), y: height }, facing }, carries: [],
        }),
      ),
      {
        id: draw, kind: "slider",
        at: {
          part: null, offset: { x: scaled(side, apart), y: level, z: front },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("gather"),
        reverse: quantity<Dimension>("pay"),
        carries: [`handle-${name}`],
        rides: turns.twist,
      },
    ]),
    // Without its matter a half is one straight cord, which is only shown as slack.
    lines: sides.map(({ name, side }): Node<IAutoMovieModelLine> => ({
      id: `rope-${name}`, color: colors.rope, radius,
      length: difference(quantity<Dimension>("half"), hand),
      ...(params.matter === undefined ? {} : { matter: params.matter }),
      from: { part: null, offset: { x: scaled(side, round), y: height } },
      to: { part: `handle-${name}`, align: { y: "min" } },
    })),
    sites: touching([
      {
        id: "anchor", 
        at: { part: "bight", axes: "model", facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } } },
      },
      ...sides.map(({ name, grip }): Node<IAutoMovieModelSite<Affordance>> => ({
        id: grip, symmetry: "round",
        at: {
          part: `handle-${name}`, axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handleDiameter, length: hand,
      })),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
type Affordance = AutoMovieArchetypeBattleRope.Affordance;
type Dimension = AutoMovieArchetypeBattleRope.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
