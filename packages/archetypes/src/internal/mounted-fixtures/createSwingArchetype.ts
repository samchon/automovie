import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { SWING_UNITS } from "./SWING_UNITS";

type Dimension = AutoMovieArchetypeSwing.Dimension;

const COLOR: string = "#2d6a4f";

const SIDES = [
  { post: "rightPost", hanger: "rightHanger", side: -1 },
  { post: "leftPost", hanger: "leftHanger", side: 1 },
] as const;

/** Declare a playground swing's fixed frame. */
export function createSwingArchetype(
  params: AutoMovieArchetypeSwing.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwing.Affordance, Dimension> {
  const { location, id, seatMass: _seatMass, ...fixed } = params;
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
        minimum: 0.001,
        reason: "The seat hangs clear of the ground.",
      },
      {
        terms: { pivot: 1, clearance: -1 },
        minimum: 0.001,
        reason: "The seat hangs below its pivot.",
      },
      {
        terms: { pivot: 1, beamDiameter: -0.5 },
        minimum: 0.001,
        reason: "The posts carry the beam.",
      },
      // @todo Waits for a relation between the parts of two models. The seat and
      // its chains are a model of their own that hangs in this frame; that
      // relation then replaces the three rows below.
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
    ]),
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
          color: COLOR,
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
        color: COLOR,
        shape: {
          type: "strut",
          radius: beam,
          from: { part: null, offset: { x: scaled(-1, post), y: pivot } },
          to: { part: null, offset: { x: post, y: pivot } },
        },
      },
    ],
    sites: touching(SIDES.map(({ hanger, side }) => ({
      id: hanger,
      kind: "socket" as const,
      at: { part: null, offset: { x: scaled(side, half), y: pivot } },
    }))),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
