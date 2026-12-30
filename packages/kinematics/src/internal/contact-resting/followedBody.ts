import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/**
 * The moving reference of a frame hold that a fixed base can follow by its
 * joints alone. Such a follower reads the free motion. It supplies no support
 * to the reference unless a load, an impact or a simulated joint calls for it.
 */
export function followedBody(
  { staging, reads }: ITimed,
  relation: number,
): { readonly leader: number; readonly follower: IAutoMovieResolvedFrameFixed } | null {
  const { statement, frames } = staging.statements[relation]!;
  if (
    statement.type !== "relation" || statement.meet !== "frames" ||
    (statement.lead !== 0 && statement.lead !== 1) ||
    statement.load !== undefined || (statement.begin?.speed ?? 0) > 0 ||
    (statement.end?.speed ?? 0) > 0
  ) return null;
  const leader = frames[1 - statement.lead]!;
  const follower = frames[statement.lead]!;
  if (
    leader.type !== "fixed" || leader.body < 0 || staging.bodies[leader.body]!.fixed ||
    follower.type !== "fixed" || follower.body < 0 || !staging.bodies[follower.body]!.fixed
  ) return null;
  const { may } = reads.statements[relation]!;
  return may.length === 1 && may[0]!.body === follower.body && may[0]!.coordinates.length > 0
    ? { leader: leader.body, follower }
    : null;
}
