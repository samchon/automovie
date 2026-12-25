import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { offsetFrame } from "./offsetFrame";

/** The frame at another place in the axes that carry it, as `splitFrame` reads both. */
export function replaceOffset(
  frame: IAutoMovieResolvedFrame,
  offset: IAutoMovieRigidTransform,
): IAutoMovieResolvedFrame {
  if (frame.type !== "derived") return { ...frame, transform: offset };
  if (frame.rule.type !== "offset")
    return offsetFrame(frame, frame.rule, offset);
  const { shift: _shift, ...rule } = frame.rule;
  return { ...frame, rule: { ...rule, by: offset } };
}
