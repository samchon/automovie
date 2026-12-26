import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * A cylinder hanging from its hook at the origin, straight or on the strands of
 * a chain.
 *
 * Three hinges at the hook swing it to and fro, sideways and round itself. The
 * strands stay taut, so bag and chain move as one.
 */
export function declareHeavyBag(
  draw: IAutoMovieModelDraw<Dimension>,
  params: Pick<AutoMovieArchetypeHeavyBag.IParams, "id" | "location" | "chain" | "squeeze" | "colors">,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...TRAINING_COLORS.heavyBag, ...params.colors };
  const { chain, squeeze } = params;
  const height = quantity<Dimension>("height");
  const diameter = quantity<Dimension>("diameter");
  const link = scaled(0.5, quantity<Dimension>("chainDiameter"));
  const count = chain?.strands ?? STRANDS;
  const strands = chain === undefined
    ? []
    : Array.from({ length: count }, (_, index): Node<IAutoMovieModelElement> => ({
        id: `chain-${index + 1}`,
        color: colors.chain,
        surface: "steel",
        shape: {
          type: "strut",
          radius: link,
          // Each strand is made fast just inside the rim of the bag's top.
          from: {
            part: "bag",
            align: { y: "max" },
            turn: { y: (360 * index) / count },
            reach: { z: difference(scaled(0.5, diameter), link) },
          },
          to: { part: null },
        },
      }));
  const hinges = [
    {
      id: "swing",
      out: { x: 1, y: 0, z: 0 },
      along: { x: 0, y: 1, z: 0 },
      travel: quantity<Dimension>("swingTravel"),
      rides: null,
    },
    {
      id: "sway",
      out: { x: 0, y: 0, z: 1 },
      along: { x: 0, y: 1, z: 0 },
      travel: quantity<Dimension>("swingTravel"),
      rides: "swing",
    },
    {
      id: "twist",
      out: { x: 0, y: 1, z: 0 },
      along: { x: 1, y: 0, z: 0 },
      travel: quantity<Dimension>("twistTravel"),
      rides: "sway",
    },
  ] as const;
  return {
    type: "model", location: params.location, id: params.id ?? "heavyBag",
    name: "heavy bag",
    draw,
    parts: [
      {
        id: "bag",
        color: colors.bag,
        shape: { type: "cylinder", radius: scaled(0.5, diameter), height },
        ...(squeeze === undefined ? {} : { yields: squeeze }),
      },
      ...strands,
    ],
    connections: [
      {
        parent: chain === undefined
          ? { part: null }
          : { part: null, offset: { y: scaled(-1, quantity<Dimension>("chain")) } },
        child: { part: "bag", align: { y: "max" } },
      },
    ],
    fits: chain === undefined
      ? []
      : [{ parts: ["bag", ...strands.map(({ id }) => id)], depth: link }],
    joints: hinges.map((
      { id, out, along, travel, rides },
    ): Node<IAutoMovieModelJoint<Affordance>> => ({
      id, kind: "hinge",
      at: { part: null, facing: { out, along } },
      travel, reverse: travel,
      carries: id === "twist" ? ["bag", ...strands.map((strand) => strand.id)] : [],
      rides,
    })),
    sites: touching([
      {
        id: "target",
        at: {
          part: "bag",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: diameter,
        depth: height,
      },
      { id: "hook", at: { part: null }, rides: null },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      ...(chain === undefined
        ? {}
        : { shares: [{ parts: strands.map(({ id }) => id), mass: quantity<Dimension>("chainMass") }] }),
      material: "composite", acoustic: "soft",
    },
  };
}
type Affordance = AutoMovieArchetypeHeavyBag.Affordance;
type Dimension = AutoMovieArchetypeHeavyBag.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Strands of a chain whose author counts none. */
const STRANDS: number = 4;
