import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { GROUND } from "./GROUND";
import type { Local } from "./Local";
import { prepareLocal } from "./prepareLocal";

export function prepareCarried(
  motion: IAutoMovieMotionHumanAuditMotion,
  carriers: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
): (t: number) => Local {
  const locals: readonly Local[] = carriers.map(
    (w: IAutoMovieMotionHumanAuditMotion.IWindow): Local =>
      prepareLocal(motion, w.contact.support),
  );
  const floor: Local = prepareLocal(motion, GROUND);
  return (t: number): Local => {
    let found: number = -1;
    for (let i: number = 0; i < carriers.length; ++i)
      if (
        carriers[i]!.start <= t &&
        (found === -1 || carriers[i]!.end >= carriers[found]!.end)
      )
        found = i;
    return found === -1 ? floor : locals[found]!;
  };
}
