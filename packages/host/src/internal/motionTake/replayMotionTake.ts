import { AutoMovieCompilerPresentation } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieProductionReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/**
 * Read the exact retained layer, including a saved outgoing cut limit, with the digest of
 * its motion.
 */
export function replayMotionTake(
  { production, anchor, occurrence }: IResolvedMotionTakeCut,
): IAutoMovieResult<AutoMovieHostMotionTake.IReplay, IAutoMovieCompilerFinding, null> {
  const { entryId }: IResolvedMotionTakeCut["occurrence"] = occurrence;
  const staged: ReturnType<typeof AutoMovieCompilerPresentation.entry> =
    AutoMovieCompilerPresentation.entry({
      production,
      entryId,
      second: anchor.outputSeconds,
      side: anchor.side === "before" ? "left" : "right",
    });
  if (!staged.success) return staged;
  const staging: ReturnType<IAutoMovieProductionReader["staging"]> =
    production.staging(entryId);
  const warnings: IAutoMovieCompilerFinding[] = [
    ...(staged.warnings ?? []),
    ...(staging.warnings ?? []),
  ];
  if (!staging.success) return { ...staging, warnings };
  return {
    success: true,
    ...(warnings.length !== 0 ? { warnings } : {}),
    value: {
      production,
      anchor,
      entryId,
      motion: staging.value.motion.digest,
      staged: staged.value,
    },
  };
}
