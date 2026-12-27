import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/**
 * One of the two iron branches of a worm, wound up from its point to the neck.
 *
 * It thickens from the point to the neck.
 *
 * @param id The start of its parts' ids.
 * @param start The turn its point stands at about the staff, degrees.
 * @param build How far it winds and how it thickens.
 * @param color The iron's color.
 * @returns Its parts from the point up, and what stands the point on the ground.
 */
export function declareWormBranch(
  id: string,
  start: number,
  build: AutoMovieArchetypeStageWorm.IBuild,
  color: string,
): {
  parts: readonly Element[];
  connection: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;
} {
  const pieces: number = Math.max(1, Math.round(build.turns * PIECES));
  const thick = quantity<Dimension>("branchDiameter");
  const tip = scaled<Dimension>(build.point, thick);
  const room = difference<Dimension>(
    quantity("ironLength"),
    quantity("socketLength"),
  );
  const out = scaled<Dimension>(
    0.5,
    difference(quantity("coilDiameter"), thick),
  );
  const radius = (piece: number) =>
    scaled<Dimension>(
      0.5 * (build.taper + ((1 - build.taper) * piece) / pieces),
      thick,
    );
  /** The place a stated number of pieces up the branch. */
  const at = (
    piece: number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelAnchor, Dimension> => ({
    part: null,
    offset: {
      y: sum(
        tip,
        scaled(piece / pieces, difference(scaled(build.wound, room), tip)),
      ),
    },
    turn: { y: start + (360 * build.turns * piece) / pieces },
    reach: { x: out },
  });
  return {
    parts: [
      {
        id: `${id}Point`,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(build.tip, thick) },
            { y: tip, outer: radius(0) },
          ],
        },
        color,
      },
      ...Array.from(
        { length: pieces },
        (_, piece): Element => ({
          id: `${id}-${piece}`,
          shape: {
            type: "strut",
            radius: radius(piece + 1),
            round: true,
            from: at(piece),
            to: at(piece + 1),
          },
          color,
        }),
      ),
      {
        id: `${id}Neck`,
        shape: {
          type: "strut",
          radius: radius(pieces),
          from: at(pieces),
          to: { part: null, offset: { y: room } },
        },
        color,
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

/** Straight pieces to one turn of a branch. */
const PIECES: number = 12;
