import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { ITarget } from "./ITarget";
import { heldBefore } from "./heldBefore";
import { turnFrames } from "./missingTurns";
import { turnsOfTarget } from "./turnsOfTarget";

/**
 * Put into a solved pose the whole turns that each goal of its target counts from the last second at
 * which its frame was held.
 *
 * The strongest goal comes first, and what it has turned is closed for the others.
 *
 * @param solved The poses that are known. One at the second from which the turns count is taken
 *   before the movement, in which its way may not lie yet.
 * @returns The same object when no turn is missing.
 */
export function turnGoals(
  timed: ITimed,
  movement: Pick<IMovement, "pieces">,
  target: Pick<ITarget, "second" | "statements" | "open">,
  solved: readonly ISolvedKnot[],
  pose: IAutoMovieResolvedPose,
  solvedAt: (second: number) => ISolvedKnot | undefined = (at) =>
    solved.find((one) => one.second === at),
): IAutoMovieResolvedPose {
  const { passes, staging, schedule } = timed;
  const goals: readonly number[] = target.statements
    .filter((number) => {
      const { statement } = staging.statements[number]!;
      return statement.type === "goal" && statement.aim.type === "frame" && statement.aim.turns !== undefined;
    })
    .sort((a, b) => (staging.statements[a]!.rank ?? 0) - (staging.statements[b]!.rank ?? 0) || a - b);
  if (!goals.length) return pose;
  const sections = rootSections(timed, true);
  let turned: IAutoMovieResolvedPose = pose;
  // A stronger request can already have its count, including zero.
  // Its hinges are then just as committed as those that moved.
  const settled = new Set<string>();
  for (const number of goals) {
    const second: number = heldBefore(timed, number);
    const known: ISolvedKnot | undefined = solvedAt(second);
    const frames = turnFrames(timed, number, target.second, sections);
    const from: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
      known !== undefined
        ? { success: true, value: known.pose }
        : readPose({
            passes,
            staging,
            pieces: movement.pieces,
            bodies: [...frames.bearing, ...frames.borne].map(({ body }) => body),
            second,
            side: second === schedule.seconds[0] ? "right" : "left",
          });
    if (!from.success) {
      findingsOf(from).forEach((finding) => passes.tell(finding));
      continue;
    }
    const answer: ReturnType<typeof turnsOfTarget> = turnsOfTarget(
      timed,
      movement,
      { second: target.second, statements: [number], open: target.open },
      from.value,
      turned,
      settled,
      frames,
    );
    findingsOf(answer).forEach((finding) => passes.tell(finding));
    turned = answer.value;
  }
  return turned;
}
