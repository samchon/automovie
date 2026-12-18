import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { refuseMotion } from "../diagnostics/refuseMotion";

/** Iterate a reached external list once before observing any of its findings. */
export function appendHumanTail(
  parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[],
  context: IAutoMovieMotionHumanActionContext,
  binding: Pick<IAutoMovieMotionHumanBinding, "tails"> | undefined,
  index: number,
): void {
  const tail: Iterable<IAutoMovieMotionHumanAuthoring.IPartOutcome> | undefined = binding?.tails?.[index];
  if (tail === undefined)
    parts.push(refuseMotion({
      kind: "parameter", axis: `tails[${index}]`, value: index,
      reason: "the binding supplies no outcome list at this index",
      fix: "supply the referenced list, which may be empty",
    }, context.offset));
  else for (const outcome of tail) parts.push(outcome);
}
