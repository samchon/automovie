import type { IHumanMotionAbortPlace } from "./IHumanMotionAbortPlace";
import { isHumanMotionAbort } from "./isHumanMotionAbort";

/** Locate only refusals thrown by the step, leaving its value and other errors intact. */
export function runLocatedHumanRefusal<T>(
  where: IHumanMotionAbortPlace,
  run: () => T,
): T {
  try {
    return run();
  } catch (error) {
    throw isHumanMotionAbort(error) ? error.locate(where) : error;
  }
}
