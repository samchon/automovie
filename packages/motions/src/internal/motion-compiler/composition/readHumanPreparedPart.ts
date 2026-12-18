import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/** Read one prepared outcome when the owning reference becomes active. */
export function readHumanPreparedPart(
  context: IAutoMovieMotionHumanActionContext,
  binding: Pick<IAutoMovieMotionHumanBinding, "parts"> | undefined,
  index: number,
): IAutoMovieMotionHumanAuthoring.IPartOutcome {
  return binding?.parts?.[index] ?? refuseHumanMotion({
    kind: "parameter",
    axis: `parts[${index}]`,
    value: index,
    reason: "the binding supplies no prepared part at this index",
    fix: "supply the referenced part in the binding",
  }, context.offset);
}
