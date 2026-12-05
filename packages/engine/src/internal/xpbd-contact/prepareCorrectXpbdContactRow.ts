import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IAutoMovieXpbdContactRow } from "./IAutoMovieXpbdContactRow";
import { preparePairXpbdContactRow } from "./preparePairXpbdContactRow";

/**
 * A contact's positional correction (Mueller et al. 2020, section 3.3.1)
 * through the pair's row (`pairXpbdContactRow`): `dlambda = (c - alphaTilde
 * lambda) / (w + alphaTilde)`, the spring's compliance `w / omega^2` so the
 * contact keeps its natural frequency against the inertia it really moves. A
 * correction that would carry a joint axis onto or past a bound holds that axis
 * and is solved again (`IAutoMovieXpbdContactRow.limit`), at most once more per
 * newly held axis.
 * Parameter omega: The contact spring's natural angular frequency, per second.
 * Parameter h: The substep, seconds.
 * Returns: The multiplier's change of one correction: the pass's articulated
 * response, each body alone when absent; the two bodies; the unit world
 * direction pushing the first body out; the depth beyond the allowed error,
 * metres; the bodies' world arms to the contact point, metres; and the
 * contact's accumulated normal multiplier.
 */
export function prepareCorrectXpbdContactRow(
  omega: number,
  h: number,
): (
  trees: AutoMovieEngineXpbdWorld.IArticulationResponder | undefined,
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody,
  away: IAutoMovieVector3,
  c: number,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
  lambda: number,
) => number {
  const stiffness: number = omega * omega;
  const square: number = h * h;
  return (trees, first, second, away, c, armA, armB, lambda) => {
    const read: () => IAutoMovieXpbdContactRow = preparePairXpbdContactRow(
      trees,
      first,
      second,
      away,
      armA,
      armB,
    );
    for (;;) {
      const row: IAutoMovieXpbdContactRow = read();
      const tilde: number = row.weight / stiffness / square;
      const total: number = row.weight + tilde;
      if (total <= 0) return 0;
      // The unilateral row may release an earlier correction down to zero.
      const delta: number = Math.max(-lambda, (c - tilde * lambda) / total);
      if (row.limit(delta)) continue;
      row.apply(delta);
      return delta;
    }
  };
}
