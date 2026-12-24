import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * One of the two iron branches of a worm, wound up from its point to the neck.
 *
 * One turn and a half round the exterior circle, with the run to the neck,
 * measures the 13 inches the manual gives a branch. It thickens from the point
 * to the neck.
 *
 * @param id The start of its parts' ids.
 * @param start The turn its point stands at about the staff, degrees.
 * @returns Its parts from the point up, and what stands the point on the ground.
 */
export function declareWormBranch(
  id: string,
  start: number,
): {
  parts: readonly Element[];
  connection: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;
} {
  const thick = quantity<Dimension>("branchDiameter");
  const tip = scaled<Dimension>(2, thick);
  const room = difference<Dimension>(
    quantity("ironLength"),
    quantity("socketLength"),
  );
  const out = scaled<Dimension>(
    0.5,
    difference(quantity("coilDiameter"), thick),
  );
  const radius = (piece: number) =>
    scaled<Dimension>(0.5 * (POINT + ((1 - POINT) * piece) / PIECES), thick);
  /** The place a stated number of pieces up the branch. */
  const at = (
    piece: number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension> => ({
    part: null,
    offset: {
      y: sum(tip, scaled(piece / PIECES, difference(scaled(WOUND, room), tip))),
    },
    turn: { y: start + piece * TURN },
    reach: { x: out },
  });
  return {
    parts: [
      {
        id: `${id}Point`,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.05, thick) },
            { y: tip, outer: radius(0) },
          ],
        },
        color: IRON,
      },
      ...Array.from(
        { length: PIECES },
        (_, piece): Element => ({
          id: `${id}-${piece}`,
          shape: {
            type: "strut",
            radius: radius(piece + 1),
            round: true,
            from: at(piece),
            to: at(piece + 1),
          },
          color: IRON,
        }),
      ),
      {
        id: `${id}Neck`,
        shape: {
          type: "strut",
          radius: radius(PIECES),
          from: at(PIECES),
          to: { part: null, offset: { y: room } },
        },
        color: IRON,
      },
    ],
    connection: {
      parent: { part: null, turn: { y: start }, reach: { x: out } },
      child: { part: `${id}Point` },
    },
  };
}
type Dimension = LongImplementDrawDimension;

type Element = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

const IRON: string = "#4a4d52";
/** Straight pieces of one branch and the turn of each, degrees. */
const PIECES: number = 18;

const TURN: number = 30;

/** Height the branches wind up to, as a share of their room below the socket. */
const WOUND: number = 0.85;

/** Thickness of a branch over its point, as a share of its greatest. */
const POINT: number = 0.25;
