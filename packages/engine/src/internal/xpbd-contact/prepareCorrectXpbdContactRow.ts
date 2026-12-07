import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { applyXpbdPositionPair } from "../xpbd-dynamics/applyXpbdPositionPair";
import { readXpbdConstraintWeight } from "../xpbd-dynamics/readXpbdConstraintWeight";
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
 * @param omega The contact spring's natural angular frequency, per second.
 * @param h The substep, seconds.
 * @returns The multiplier's change of one correction: the pass's articulated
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
    if (trees === undefined || (!trees.has(first) && !trees.has(second))) {
      const weight: number =
        readXpbdConstraintWeight(first, away, armA) +
        readXpbdConstraintWeight(second, away, armB);
      const tilde: number = weight / stiffness / square;
      const total: number = weight + tilde;
      if (total <= 0) return 0;
      const delta: number = Math.max(-lambda, (c - tilde * lambda) / total);
      const px: number = away.x * delta;
      const py: number = away.y * delta;
      const pz: number = away.z * delta;
      if (first.dynamic)
        applyXpbdPositionPair(first, null, { x: px, y: py, z: pz }, armA, armA);
      if (second.dynamic)
        applyXpbdPositionPair(
          second,
          null,
          { x: px * -1, y: py * -1, z: pz * -1 },
          armB,
          armB,
        );
      return delta;
    }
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
