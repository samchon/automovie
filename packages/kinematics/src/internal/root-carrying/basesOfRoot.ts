import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesRead } from "../frame-owners/bodiesRead";

/** Tell whether bases state the root of a body, and beside which bodies. */
export function basesOfRoot(
  staging: IAutoMovieResolvedStaging,
  body: number,
): IBasesOfRoot {
  const beside: Set<number> = new Set();
  let any: boolean = false;
  for (const { statement, bodies, frames } of staging.statements) {
    if (
      statement.type !== "base" ||
      statement.root === undefined ||
      bodies[0] !== body
    )
      continue;
    any = true;
    if (statement.root.in !== undefined)
      for (
      const one of
      bodiesRead(staging, frames[0]!)
    )
      beside.add(one);
  }
  const { start } = staging.bodies[body]!;
  if (any && start !== null)
    for (const one of bodiesRead(staging, start.in)) beside.add(one);
  beside.delete(body);
  return { any, beside };
}

/** What the bases of one body state of its root. */
interface IBasesOfRoot {
  /** Whether one states a place of it. */
  readonly any: boolean;

  /** Numbers of the other bodies in whose frames they state it, or in one of which it begins. */
  readonly beside: ReadonlySet<number>;
}
