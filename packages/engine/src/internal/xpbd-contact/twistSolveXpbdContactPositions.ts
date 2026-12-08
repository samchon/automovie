import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { ZERO } from "../vectors/vector3/ZERO";
import { displaceXpbdBody } from "../xpbd-dynamics/displaceXpbdBody";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { prepareTwistRow } from "./prepareTwistRow";
import { turnSolveXpbdContactPositions } from "./turnSolveXpbdContactPositions";

/**
 * One static torsional friction correction of a patch: the pair's relative
 * turn about the normal since the substep's start, `theta`, is undone by the
 * multiplier change `dlambda = -theta / w` (Mueller et al. 2020, eq. 4 with
 * zero compliance), `w` the row's generalised inverse inertia about the
 * normal, while the accumulated multiplier stays within `bound`. A move
 * that would carry a joint axis onto a bound holds that axis and is solved
 * again, as the patch friction's is.
 */
export function twistSolveXpbdContactPositions(
  trees: AutoMovieEngineXpbdWorld.IArticulationResponder | undefined,
  head: AutoMovieEngineXpbdWorld.IContact,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
  bound: number,
): void {
  const first: AutoMovieEngineXpbdBody = head.a.body;
  const second: AutoMovieEngineXpbdBody = head.b.body;
  const turnA: IAutoMovieVector3 = turnSolveXpbdContactPositions(first);
  const turnB: IAutoMovieVector3 = turnSolveXpbdContactPositions(second);
  const n: IAutoMovieVector3 = head.normal;
  const turned: number =
    n.x * (turnA.x - turnB.x) +
    n.y * (turnA.y - turnB.y) +
    n.z * (turnA.z - turnB.z);
  if (turned === 0) return;
  if (trees === undefined || (!trees.has(first) && !trees.has(second))) {
    const weight: number =
      readXpbdConstraintWeight(first, n) + readXpbdConstraintWeight(second, n);
    if (weight <= 0) return;
    const next: number = Math.min(
      bound,
      Math.max(-bound, head.twistLambda - turned / weight),
    );
    const amount: number = next - head.twistLambda;
    head.twistLambda = next;
    const mx: number = n.x * amount;
    const my: number = n.y * amount;
    const mz: number = n.z * amount;
    if (first.dynamic)
      displaceXpbdBody(
        first,
        ZERO,
        first.frozenInverseInertia({ x: mx, y: my, z: mz }),
      );
    if (second.dynamic)
      displaceXpbdBody(
        second,
        ZERO,
        second.frozenInverseInertia({ x: mx * -1, y: my * -1, z: mz * -1 }),
      );
    return;
  }
  const read: () => IAutoMovieXpbdContactRow = prepareTwistRow(
    trees,
    first,
    second,
    n,
    armA,
    armB,
  );
  for (;;) {
    const row: IAutoMovieXpbdContactRow = read();
    if (row.weight <= 0) return;
    const next: number = Math.min(
      bound,
      Math.max(-bound, head.twistLambda - turned / row.weight),
    );
    const amount: number = next - head.twistLambda;
    if (row.limit(amount)) continue;
    head.twistLambda = next;
    row.apply(amount);
    return;
  }
}
