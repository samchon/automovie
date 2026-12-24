import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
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
    id: id ?? "swing",
    location,
    name: "swing",
    draw: authoredDraw<Dimension>("swing", SWING_UNITS, fixed, undefined, [
      {
        terms: { clearance: 1, thickness: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The seat hangs clear of the ground.",
      },
      {
        terms: { pivot: 1, clearance: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The seat hangs below its pivot.",
      },
      {
        terms: { pivot: 1, beamDiameter: -0.5 },
        minimum: 0,
        open: "minimum",
        reason: "The posts carry the beam.",
      },
      {
        terms: { pivot: 1, clearance: -1, grip: -1, gripLength: -0.5 },
        minimum: 0,
        reason: "The full grip must lie below the pivot.",
      },
      {
        terms: { grip: 1, gripLength: -0.5 },
        minimum: 0,
        reason: "The grip must clear the seat.",
      },
      {
        terms: { sideAllowance: 1, postDiameter: -0.5, chainDiameter: -0.5 },
        minimum: 0,
        reason: "The seat and its chains hang between the posts.",
      },
      {
        terms: { mass: 1, seatMass: -1 },
        minimum: 0,
        reason: "The seat is a part of the swing's mass.",
      },
    ]),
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
