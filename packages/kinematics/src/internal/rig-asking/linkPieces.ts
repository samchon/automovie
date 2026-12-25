import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { IRelationAsk } from "./IRelationAsk";
import type { IRelationPiece } from "./IRelationPiece";

/**
 * List the links of a rig without solids, and behind them each piece that a relation
 * names as a link of its own that never moves on its carrier.
 *
 * @returns The links, and the number of each piece among them.
 */
export function linkPieces(rig: IAutoMovieResolvedRig, asks: readonly IRelationAsk[]): {
  readonly links: readonly AutoMoviePhysicsClearancePreparing.ILink[];
  readonly numbers: ReadonlyMap<IRelationPiece, number>;
} {
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = rig.links.map(
    ({ parent, joint }) => ({
      parent,
      line: joint === -1 ? null : lineOf(rig.rig.joints![joint]!.motion),
      solids: [],
    }),
  );
  const numbers: Map<IRelationPiece, number> = new Map();
  for (const { pairs } of asks)
    for (const { a, b, measure } of pairs)
      for (const piece of measure === null ? [a, b] : []) {
        if (numbers.has(piece)) continue;
        numbers.set(piece, links.length);
        links.push({ parent: piece.link, line: null, solids: piece.solids });
      }
  return { links, numbers };

  /** The line about which a joint turns, when it does nothing else. */
  function lineOf(motion: IAutoMovieRigJointMotion): IAutoMovieVector3 | null {
    if (motion.type !== "axes" || motion.axes.length !== 1) return null;
    return motion.axes[0]!.motion === "turn" ? motion.axes[0]!.direction : null;
  }
}
