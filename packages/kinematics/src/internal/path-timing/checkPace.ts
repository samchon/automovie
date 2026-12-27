import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { stagedFinding } from "../staged-motion/stagedFinding";

/** One finding where marks stand beside a pace that has its own law. */
export function checkPace({
  pace,
  marks,
}: Pick<AutoMovieKinematicsPathTiming.IProps, "pace" | "marks">): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  if (marks.length === 0 || pace.type === "keyed") return [];
  return [stagedFinding("AutoMovieKinematicsPathTiming.time", {
    kind: "conflict",
    value: pace.type,
    expected: "A keyed pace, or no seconds at places of the way",
    reason: `The pace is ${pace.type} and gives every place its second itself. ${marks.length} of them state one too. The stated seconds are kept, and the pace between them follows from them.`,
    fix: "State a keyed pace, leave out the seconds, or divide the way there.",
  })];
}
