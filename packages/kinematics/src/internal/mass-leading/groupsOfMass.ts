import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { reachedSpans } from "../span-correcting/reachedSpans";

/**
 * Tell which bodies a common mass has with all that they carry, by the spans of
 * a time in which these stay the same.
 *
 * @param bodies Numbers of the bodies that the mass names.
 */
export function groupsOfMass(
  timed: Pick<ITimed, "staging" | "holders" | "schedule">,
  bodies: Int32Array,
  during: IAutoMovieMotionInterval,
): ReturnType<typeof reachedSpans> {
  const none: Int32Array = new Int32Array(0);
  return reachedSpans(
    timed,
    {
      parts: Array.from(bodies, (body) => ({ body, links: none, solids: none })),
      carried: true,
    },
    false,
    during,
  );
}
