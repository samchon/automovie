import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { preparePhysicalBalanceDisturbanceSpan } from "../physical-balance/preparePhysicalBalanceDisturbanceSpan";

export function preparePhysicalSpanPoseEntry(
  recorded: NonNullable<IAutoMoviePhysicalRecoveryState["span"]>,
  started: boolean = false,
  handed: boolean = false,
): IAutoMovieEnginePhysicalBinding.ISpansEntry {
  const { time, pushes, reactionDelay, ...setup } = recorded;
  return {
    input: recorded,
    started,
    handed,
    span: preparePhysicalBalanceDisturbanceSpan({
      ...setup,
      seconds: time,
      ...(pushes === undefined
        ? {}
        : {
            pushes: pushes.map(({ time: seconds, velocity }) => ({
              seconds,
              velocity,
            })),
          }),
      ...(reactionDelay === undefined
        ? {}
        : { reactionSeconds: reactionDelay }),
    }),
  };
}
