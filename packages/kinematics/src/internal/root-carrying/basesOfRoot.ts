import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesRead } from "../frame-owners/bodiesRead";

const EMPTY_SET: ReadonlySet<number> = new Set();
const NO_BASES: IBasesOfRoot = { any: false, beside: EMPTY_SET };

/** Tell whether bases state the root of a body, and beside which bodies. */
export function basesOfRoot(
  staging: IAutoMovieResolvedStaging,
  body: number,
): IBasesOfRoot {
  let any: boolean = false;
  let beside: Set<number> | undefined;
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const { statement, bodies, frames } = staging.statements[i]!;
    if (
      statement.type !== "base" ||
      (statement.root === undefined && statement.phasePose?.writesRoot !== true) ||
      bodies[0] !== body
    )
      continue;
    any = true;
    if (statement.root?.in !== undefined) {
      beside ??= new Set();
      for (const one of bodiesRead(staging, frames[0]!)) beside.add(one);
    }
    if (statement.phasePose?.support !== undefined) {
      beside ??= new Set();
      const supportIdx: number = statement.root?.in !== undefined ? 1 : 0;
      for (const one of bodiesRead(staging, frames[supportIdx]!)) beside.add(one);
    }
  }
  if (!any) return NO_BASES;
  const { start } = staging.bodies[body]!;
  if (start !== null) {
    beside ??= new Set();
    for (const one of bodiesRead(staging, start.in)) beside.add(one);
  }
  if (beside === undefined) return { any: true, beside: EMPTY_SET };
  beside.delete(body);
  return { any: true, beside };
}

/** What the bases of one body state of its root. */
interface IBasesOfRoot {
  /** Whether one states a place of it. */
  readonly any: boolean;

  /** Numbers of the other bodies in whose frames they state it, or in one of which it begins. */
  readonly beside: ReadonlySet<number>;
}
