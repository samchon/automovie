import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { SWING_FIT } from "./SWING_FIT";
import { SWING_UNITS } from "./SWING_UNITS";
import { declareSwingSeat } from "./declareSwingSeat";

type Dimension = AutoMovieArchetypeSwing.Dimension;

const SIDES = [
  { post: "rightPost", side: -1 },
  { post: "leftPost", side: 1 },
] as const;

/** A seat that swings on two chains under a beam on two posts. */
export function createSwingArchetype(
  params: AutoMovieArchetypeSwing.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwing.Affordance, Dimension> {
  const { location, id, colors: chosen, ...fixed } = params;
  const colors = { ...FIXTURE_COLORS.swing, ...chosen };
  const seat = declareSwingSeat(colors);
  const pivot = quantity<Dimension>("pivot");
  const half = scaled(0.5, quantity<Dimension>("seatWidth"));
  const post = sum(half, quantity<Dimension>("sideAllowance"));
  const beam = scaled(0.5, quantity<Dimension>("beamDiameter"));
  return {
    type: "model",
    rig: { symmetries: sidesAlike([["leftChain", "rightChain"]]) },
    id: id ?? "swing",
    location,
    name: "swing",
    draw: authoredDraw<Dimension>("swing", SWING_UNITS, fixed, undefined, SWING_FIT),
    relations: seat.relations,
    parts: [
      ...SIDES.map(
        ({
          post: name,
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: name,
          color: colors.frame,
          shape: {
            type: "strut",
            radius: scaled(0.5, quantity<Dimension>("postDiameter")),
            from: { part: null, offset: { x: scaled(side, post) } },
            to: {
              part: null,
              offset: { x: scaled(side, post), y: difference(pivot, beam) },
            },
          },
        }),
      ),
      {
        id: "beam",
        color: colors.frame,
        shape: {
          type: "strut",
          radius: beam,
          from: { part: null, offset: { x: scaled(-1, post), y: pivot } },
          to: { part: null, offset: { x: post, y: pivot } },
        },
      },
      ...seat.parts,
    ],
    connections: seat.connections,
    // Each chain starts on the beam's axis.
    fits: [
      {
        parts: ["beam", "leftChainLink", "rightChainLink"],
        depth: {
          operator: "max",
          left: beam,
          right: scaled(0.5, quantity<Dimension>("chainDiameter")),
        },
      },
    ],
    joints: seat.joints,
    sites: seat.sites,
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [
        {
          parts: seat.parts.map((part) => part.id),
          mass: quantity<Dimension>("seatMass"),
        },
      ],
      material: "steel",
    },
  };
}
