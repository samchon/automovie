import type { IAutoMovieMotionHumanAuthoring, IAutoMovieMotionHumanPreparedCuts, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import type { IMotionActionRequests } from "./IMotionActionRequests";
import { motionActionOwners } from "./motionActionOwners";

/**
 * Lower a native source and its conditional layer publication together.
 * A failed source cannot demand the result's clock, cuts or iterable.
 * Preserve the original layer order and stage diagnostics on success.
 */
export function compileMotionAction<K extends keyof IMotionActionRequests>(
  kind: K,
  compose: IHumanCompositionPlan<string, never>["prepare"],
): (
  context: IMotionActionRequests[K][0],
  options: IMotionActionRequests[K][1],
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]> {
  const owner: (typeof motionActionOwners)[K] = motionActionOwners[kind];

  return (
    context: IMotionActionRequests[K][0],
    options: IMotionActionRequests[K][1],
  ): ReturnType<typeof compose> => {
    const source: IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null> =
      owner.prepare(context, options);
    if (!source.success) return source;
    const { phases, base, parts }: typeof source.value = source.value;
    const interrupts: IAutoMovieMotionHumanPreparedCuts | undefined =
      owner.interrupts === "source" ? source.value.interrupts : options.interrupts;
    const decisive: string | undefined = owner.decisive === "source" ? source.value.decisive : undefined;
    const yields: IMotionActionRequests[K][1]["yields"] = options.yields;
    return withContactWarnings(compose(context, {
      summaries: [phases], parts: [base], tails: [parts],
      ...(interrupts !== undefined && { interrupts }),
      ...(decisive !== undefined && { decisive }),
      ...(yields !== undefined && { yields }),
    }), source);
  };
}
