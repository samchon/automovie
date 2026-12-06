import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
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
  const turned: number = dotVector3(
    head.normal,
    subtractVector3(turnSolveXpbdContactPositions(first), turnSolveXpbdContactPositions(second)),
  );
  if (turned === 0) return;
  const read: () => IAutoMovieXpbdContactRow = prepareTwistRow(
    trees,
    first,
    second,
    head.normal,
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
