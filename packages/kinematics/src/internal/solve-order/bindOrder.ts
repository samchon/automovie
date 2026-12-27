import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import { prepareOrder } from "./prepareOrder";

/**
 * Answer the orders that are asked of one staging after another, each staging from one preparation.
 *
 * The order hangs on the statements and the rigs. A staging that differs only in where its bodies
 * start is the same one. Whoever changes a statement goes on with the changed ones, so only the
 * staging that was asked last is kept.
 */
export function bindOrder(): typeof AutoMovieKinematicsSolveOrder.order {
  let known: IPrepared | null = null;
  return ({ reads, staging, ...asked }) => {
    if (
      known === null ||
      known.reads !== reads ||
      !isSame(known.staging, staging)
    )
      known = { staging, reads, order: prepareOrder(staging, reads) };
    return { success: true, value: known.order(asked) };
  };
}

/** The staging that was asked last, with what was prepared for it. */
interface IPrepared {
  readonly staging: IAutoMovieResolvedStaging;
  readonly reads: IAutoMovieResolvedReads;
  readonly order: ReturnType<typeof prepareOrder>;
}

function isSame(
  one: IAutoMovieResolvedStaging,
  other: IAutoMovieResolvedStaging,
): boolean {
  return one === other || (
    one.statements === other.statements &&
    one.bodies.length === other.bodies.length &&
    one.bodies.every(({ rig, fixed }, body: number): boolean =>
      rig === other.bodies[body]!.rig && fixed === other.bodies[body]!.fixed)
  );
}
