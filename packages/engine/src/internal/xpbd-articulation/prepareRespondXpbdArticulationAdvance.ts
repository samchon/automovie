import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IXpbdJointRelation } from "../xpbd-joint/IXpbdJointRelation";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IRespondXpbdArticulationMove } from "./IRespondXpbdArticulationMove";
import type { IRespondXpbdArticulationPrepared } from "./IRespondXpbdArticulationPrepared";
import type { IRespondXpbdArticulationTouched } from "./IRespondXpbdArticulationTouched";
import { relateRespondXpbdArticulation } from "./relateRespondXpbdArticulation";
import { displaceXpbdBody } from "../xpbd-dynamics/displaceXpbdBody";

/**
 * Take each tree's move by a multiplier in joint space: the root by its own
 * change, every other body placed by its joint's model at its new position
 * variables, parents first (Featherstone 2008, chapter 4: a body's pose is its
 * parent's composed with the joint transform `X_J(q)`), and each free
 * coordinate advanced by its rate.
 */
export function prepareRespondXpbdArticulationAdvance(
  touched: readonly IRespondXpbdArticulationTouched[],
  moves: readonly (IRespondXpbdArticulationMove | undefined)[],
): (scale: number) => void {
  return (scale) => {
    for (const [at, move] of moves.entries()) {
      if (move === undefined) continue;
      const tree: IRespondXpbdArticulationPrepared = touched[at]!.prepared!;
      // The joints' present relations, read before any body moves.
      const before: IXpbdJointRelation[] = tree.tree.edges.map(
        (edge) => relateRespondXpbdArticulation(edge.joint),
      );
      const c: number[] = move.change[0]!;
      const top: AutoMovieEngineXpbdBody = tree.tree.states[0]!.body;
      displaceXpbdBody(
        top,
        scaleVector3(
          readXpbdArticulationPointChange(
            c,
            subtractVector3(top.center, tree.tree.origin),
          ),
          scale,
        ),
        { x: c[0]! * scale, y: c[1]! * scale, z: c[2]! * scale },
      );
      tree.tree.edges.forEach(({ joint }, e: number): void =>
        joint.place(
          before[e]!,
          move.rates[e]!.map((rate: number): number => rate * scale),
        ),
      );

      // Each free coordinate moves by its rate per unit multiplier.
      tree.coordinates.forEach((row: (number | null)[], e: number): void =>
        row.forEach((q: number | null, k: number): void => {
          if (q !== null) row[k] = q + move.rates[e]![k]! * scale;
        }),
      );
    }
  };
}
