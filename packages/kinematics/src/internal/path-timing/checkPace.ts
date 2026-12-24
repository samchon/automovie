import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { stagedFinding } from "../staged-motion/stagedFinding";

/**
 * One finding for each statement that the pace does not take: marks beside a pace that
 * has its own law, and numbers that were not read into plain ones before.
 */
export function checkPace({
  pace,
  marks,
}: Pick<AutoMovieKinematicsPathTiming.IProps, "pace" | "marks">): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (marks.length > 0 && pace.type !== "keyed")
    errors.push(stagedFinding("AutoMovieKinematicsPathTiming.time", {
      kind: "conflict",
      value: pace.type,
      expected: "A keyed pace, or no seconds at places of the way",
      reason: `The pace is ${pace.type} and gives every place its second itself. ${marks.length} of them state one too. The stated seconds are kept, and the pace between them follows from them.`,
      fix: "State a keyed pace, leave out the seconds, or divide the way there.",
    }));
  if (pace.type === "eased")
    for (const number of [pace.peak, pace.passes])
      if (number !== undefined && typeof number !== "number")
        errors.push(stagedFinding("AutoMovieKinematicsPathTiming.time", {
          kind: "unsupported",
          value: number.type,
          expected: "A plain number",
          reason: "A number of the pace depends on something else and was not read before the way was timed. It is timed as if the number were not stated.",
          fix: "State it as a plain number.",
        }));
  return errors;
}
