import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { authoredDraw } from "../device-parts/authoredDraw";
import { SWING_SEAT_UNITS } from "./SWING_SEAT_UNITS";

type Dimension = AutoMovieArchetypeSwing.SeatDimension;

const CHAINS = [
  { id: "rightChain", link: "rightChainLink", side: "min", x: -0.5 },
  { id: "leftChain", link: "leftChainLink", side: "max", x: 0.5 },
] as const;

/**
 * A seat hanging on a chain at each side from the pivot axis, which is the
 * model's origin.
 */
export function declareSwingSeat(
  swing: AutoMovieArchetypeSwing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwing.SeatAffordance,
  Dimension
> {
  const {
    pivot,
    clearance,
    seatWidth: width,
    seatDepth: depth,
    seatMass: mass,
    grip,
    gripLength,
    thickness,
    chainDiameter,
  } = swing;
  const across = quantity<Dimension>("width");
  const deep = quantity<Dimension>("depth");
  const chain = quantity<Dimension>("chainDiameter");
  return {
    type: "model",
    id: swing.id === undefined ? "swingSeat" : `${swing.id}-seat`,
    location: swing.location,
    name: "swing seat",
    draw: authoredDraw<Dimension>(
      "swingSeat",
      SWING_SEAT_UNITS,
      {
        pivot,
        clearance,
        width,
        depth,
        mass,
        grip,
        gripLength,
        thickness,
        chainDiameter,
      },
      undefined,
      [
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
        // @todo Waits for the engine's statement that a grip's whole length lies
        // on the bar that carries it. Then it replaces the two rows below.
        {
          terms: { length: 1, grip: -1, gripLength: -0.5 },
          minimum: 0,
          reason: "The full grip must lie below the pivot.",
        },
        {
          terms: { grip: 1, gripLength: -0.5 },
          minimum: 0,
          reason: "The grip must clear the seat.",
        },
      ],
      undefined,
      {
        length: difference(
          quantity<Dimension>("pivot"),
          quantity<Dimension>("clearance"),
        ),
      },
    ),
    parts: [
      {
        id: "seat",
        color: "#222222",
        shape: {
          type: "box",
          width: across,
          height: quantity<Dimension>("thickness"),
          depth: deep,
        },
      },
      ...CHAINS.map(
        ({
          link,
          side,
          x,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: link,
          color: "#9a9a9a",
          // @todo Waits for a line in a model's declaration: a chain of a stated
          // length and weight between two anchors that bends and slackens. Then
          // it replaces this stiff rod and the grip rides it.
          shape: {
            type: "strut",
            radius: scaled(0.5, chain),
            from: { part: null, offset: { x: scaled(x, across) } },
            to: { part: "seat", align: { x: side, y: "max" } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(-1, quantity<Dimension>("length")) },
        },
        child: { part: "seat", align: { y: "max" } },
      },
    ],
    sites: [
      ...CHAINS.map(
        ({
          id,
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeSwing.SeatAffordance>,
          Dimension
        > => ({
          id,
          kind: "handle",
          symmetry: "round",
          grip: "power",
          at: {
            part: "seat",
            align: { x: side, y: "max" },
            offset: { y: quantity<Dimension>("grip") },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          length: quantity<Dimension>("gripLength"),
          aperture: chain,
        }),
      ),
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: across,
        depth: deep,
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "rubber" },
  };
}
