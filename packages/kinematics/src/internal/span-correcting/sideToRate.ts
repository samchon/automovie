import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ISolvedKnot } from "./ISolvedKnot";
import { isMovedAnew } from "./isMovedAnew";

/**
 * Tell for which side of its second a pose that is taken again needs new rates.
 *
 * The rates of a second belong to the way of its roots and to the contacts that hold there. A target was solved
 * before the masses laid the roots, so its joints hold a contact at its place but not at its speed. That counts at
 * the begin and at the end of a contact, and as well in the middle of one, where one rate serves both sides.
 *
 * Only a contact that joints of the span bear can be served by rates. Where nothing beside it moves, and where the
 * target already had the speeds that the movement has, nothing is asked.
 *
 * @param target The solve that found the pose.
 * @param pose The same pose with the rates of the movement that is there now.
 * @returns `null` where the rates of `pose` stay.
 */
export function sideToRate(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  { statements, unknowns }: Pick<IAutoMovieResolvedSpan, "statements" | "unknowns">,
  target: Pick<ISolvedKnot, "second" | "pose">,
  pose: IAutoMovieResolvedPose,
): AutoMovieCompilerSide | "both" | null {
  const { second } = target;
  let side: AutoMovieCompilerSide | "both" | null = null;
  for (const index of statements) {
    const { statement, frames } = staging.statements[index]!;
    if (statement.type !== "relation") continue;
    const { start, end } = statementInterval(staging, seconds, index);
    if (start === end || second < start || end < second) continue;
    const bodies: readonly number[] = frames.slice(0, 2).flatMap(
      (frame) => (frame.type === "fixed" && frame.body >= 0 ? [frame.body] : []),
    );
    if (
      !bodies.some((body) => unknowns.some((one) => one.body === body && one.coordinates.length > 0))
    )
      continue;
    if (!bodies.some((body) => isMovedAnew(staging, target.pose, pose, body)))
      continue;
    if (start < second && second < end) {
      side ??= "both";
      continue;
    }
    const held: AutoMovieCompilerSide = start === second ? "right" : "left";
    // Where one contact ends and another one begins, each side is asked by itself later on.
    if (side !== null && side !== "both" && side !== held) return null;
    side = held;
  }
  return side;
}
