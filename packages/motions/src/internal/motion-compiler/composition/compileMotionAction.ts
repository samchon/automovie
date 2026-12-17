import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieResult,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import type { IMotionActionRequests } from "./IMotionActionRequests";
import type { IMotionActionSource } from "./IMotionActionSource";
import { motionActionOwners } from "./motionActionOwners";

/**
 * Lower a native source and its conditional layer publication together.
 * A refusal without a value consumes no policy. A playable prefix keeps
 * its source findings ahead of any additional composition findings.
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
    const source: IAutoMovieResult<IMotionActionSource, IAutoMovieMotionError, IMotionActionSource | null> =
      owner.prepare(context, options);
    if (source.value === null) return noHumanMotionValue(source);
    const { phases, base, parts }: typeof source.value = source.value;
    const interrupts: IAutoMovieMotionHumanPreparedCuts | undefined =
      owner.interrupts === "source"
        ? source.value.interrupts
        : options.interrupts;
    const decisive: string | undefined = owner.decisive === "source"
      ? source.value.decisive
      : undefined;
    const yields: IMotionActionRequests[K][1]["yields"] = options.yields;
    const result: ReturnType<typeof compose> = withContactWarnings(
      compose(context, {
        summaries: [phases],
        parts: [base],
        tails: [parts ?? []],
        ...(interrupts !== undefined && { interrupts }),
        ...(decisive !== undefined && { decisive }),
        ...(yields !== undefined && { yields }),
      }),
      source,
    );
    if (source.success) return result;
    return {
      ...result,
      success: false,
      errors: result.success
        ? source.errors
        : [...source.errors, ...result.errors],
    };
  };
}
