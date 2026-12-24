import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ITieState } from "./ITieState";
import type { RigCoupling } from "./RigCoupling";
import type { RigTie } from "./RigTie";
import { changingTie } from "./changingTie";
import { followRod } from "./followRod";

/**
 * Give a rig as it is while its ties keep their states.
 *
 * Whatever is engaged becomes a plain coupling with the bounds that it has then, and one that is
 * not becomes a sum over nothing without bounds. Each keeps its place in the list. So whoever
 * reads the rig over a time in which no state changes needs to know nothing of conditions, begins
 * and one ways. A rig without them is given back as it is.
 *
 * A crank that counts from another place than its own, or drives its slide one way, is read from
 * a table of whole degrees, which misses the slide by some hundred-thousandths of the crank.
 *
 * @param states One for each coupling, as `carryTies` gives them.
 */
export function engageTies(
  rig: IAutoMovieResolvedRig,
  states: readonly ITieState[],
): IAutoMovieResolvedRig {
  if (rig.couplings.every((coupling) => changingTie(coupling) === null))
    return rig;
  // Another state is another rig for whoever keeps its answers by the digest.
  const told: string = states
    .map(({ engaged, at, caught }) => (engaged ? `${at},${caught ?? ""}` : "-"))
    .join(";");
  return {
    ...rig,
    digest: `${rig.digest}/${told}`,
    couplings: rig.couplings.map((coupling, index): RigCoupling => {
      const tie: RigTie | null = changingTie(coupling);
      return tie === null ? coupling : engage(tie, states[index]!);
    }),
  };
}

function engage(
  { while: _, engaged: __, oneWay, ...law }: RigTie,
  { engaged, at, caught }: ITieState,
): RigCoupling {
  if (!engaged) return FREE;
  const way: number = oneWay?.sign ?? 0;
  if (law.type !== "sum" && way === 0 && at === 0) return law;
  if (law.type === "swing")
    return { ...law, rows: law.rows.map((one, index) => (index % 2 ? one + at : one)) };
  const sum: IAutoMovieResolvedRig.ISum = law.type === "sum"
    ? { ...law, least: law.least + at, most: law.most + at }
    : {
        type: "sum",
        coordinates: Int32Array.of(law.follower, law.leader),
        factors: Float64Array.of(1, -1),
        tables: [
          null,
          law.type === "table"
            ? { rows: law.rows, repeats: law.repeats === true }
            : { rows: turnCrank(law), repeats: true },
        ],
        // One that goes one way is open on the side to which it goes.
        least: way < 0 ? -Infinity : at,
        most: way > 0 ? Infinity : at,
        ...(law.holds && { holds: law.follower }),
      };
  if (caught === null || way === 0) return sum;
  // Nothing is caught beyond the range, which holds in any case.
  return way > 0
    ? {
        ...sum,
        least: Math.min(sum.most, Math.max(sum.least, at + caught)),
      }
    : {
        ...sum,
        most: Math.max(sum.least, Math.min(sum.most, at + caught)),
      };
}

/** The slide of a crank at each whole degree of one round. */
function turnCrank(rod: IAutoMovieResolvedRig.IRod): Float64Array {
  return Float64Array.from({ length: 2 * (DEGREES + 1) }, (_, index) => {
    const turn: number = rod.dead + Math.floor(index / 2);
    // The round ends where it began, to the last bit.
    return index % 2 === 0
      ? turn
      : followRod(rod, index === 2 * DEGREES + 1 ? rod.dead : turn).value;
  });
}

/** Degrees of a round. */
const DEGREES: number = 360;

/** A sum over nothing, which binds nothing. */
const FREE: IAutoMovieResolvedRig.ISum = {
  type: "sum",
  coordinates: new Int32Array(0),
  factors: new Float64Array(0),
  least: -Infinity,
  most: Infinity,
};
