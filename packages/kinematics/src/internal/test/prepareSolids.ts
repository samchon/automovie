import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { acceptStaged } from "./acceptStaged";

/** Prepare the solids of all bodies of a staging and name the pairs by body and link. */
export function prepareSolids(
  { bodies }: IAutoMovieResolvedStaging,
  pairs: readonly prepareSolids.IPair[],
  slack: number = 0,
): AutoMovieKinematicsStatementMeasuring.ISolids {
  const first: number[] = [];
  const links = bodies.flatMap(({ rig }) => {
    const begin: number = first.length === 0 ? 0 : first.at(-1)! + bodies[first.length - 1]!.rig.links.length;
    first.push(begin);
    return rig.links.map(({ id, parent }) => ({
      parent: parent < 0 ? -1 : begin + parent, line: null, solids: rig.rig.links.find((link) => link.id === id)!.solids,
    }));
  });
  const find = ([body, link]: readonly [body: string, link: string]): number => {
    const number: number = bodies.findIndex(({ id }) => id === body);
    assert.ok(number >= 0, `Unknown body "${body}".`);
    const local = bodies[number]!.rig.links.findIndex(({ id }) => id === link);
    assert.ok(local >= 0, `Unknown link "${link}" on "${body}".`);
    return first[number]! + local;
  };
  return {
    bodies: acceptStaged(AutoMoviePhysicsClearancePreparing.prepare({ links })), first: Int32Array.from(first), slack,
    pairs: pairs.map(({ a, b, gap, statement = null, rank = 100 }) => ({ pair: { type: "apart", a: find(a), b: find(b), gap }, statement, rank })),
  };
}
export namespace prepareSolids {
  /** Two links that stay apart. */
  export interface IPair {
    /** The id of one body and of its link. */
    readonly a: readonly [body: string, link: string];

    /** The id of the other body and of its link. */
    readonly b: readonly [body: string, link: string];

    /** Metres that stay between them. */
    readonly gap: number;

    /** Number of the statement that asks for it. Absent, the shared margin does. */
    readonly statement?: number;

    /** Its rank. Absent, 100. */
    readonly rank?: number;
  }
}
