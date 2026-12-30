import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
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
  const radius = scaled<Dimension>(0.5, thick);
  return {
    parts: [
      {
        id: `${id}Point`,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(build.tip, thick) },
            { y: tip, outer: scaled(build.taper, radius) },
          ],
        },
        color,
      },
      {
        id,
        shape: {
          type: "path",
          radius,
          round: true,
          points: [{ x: 0, y: tip, z: 0 }, { x: 0, y: room, z: 0 }],
          helix: {
            start,
            turns: build.turns,
            radius: out,
            rise: difference(scaled(build.wound, room), tip),
            segmentsPerTurn: 12,
            taper: build.taper,
          },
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
