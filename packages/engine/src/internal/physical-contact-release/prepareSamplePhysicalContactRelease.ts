import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import { preparePhysicalContactRelease } from "./preparePhysicalContactRelease";
import { releasePhysicalTrackingTarget } from "./releasePhysicalTrackingTarget";

/** Prepare causal contact withdrawal for a target read without a receipt index. */
export function prepareSamplePhysicalContactRelease(
  body: IAutoMoviePhysicalSimulationInput.IBody,
): (
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  contacts: readonly IAutoMovieContactReceipt[],
  t: number,
  released: boolean,
) => AutoMovieEnginePhysicalTracking.ISampledTarget {
  const policy: ReturnType<typeof preparePhysicalContactRelease> =
    preparePhysicalContactRelease(body);
  if (policy === undefined)
    return (
      target: IAutoMoviePhysicalSimulationInput.ITarget,
      _: readonly IAutoMovieContactReceipt[],
      __: number,
      released: boolean,
    ): AutoMovieEnginePhysicalTracking.ISampledTarget => ({ target, released });
  const release = body.releaseOnContact!;
  return (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
    before: boolean,
  ): AutoMovieEnginePhysicalTracking.ISampledTarget => {
    const released: boolean =
      before ||
      (t >= release.start &&
        contacts.some((receipt: IAutoMovieContactReceipt): boolean => {
          if (!policy.matches(receipt)) return false;
          const samples: IAutoMovieContactReceipt.ISample[] | undefined =
            receipt.samples;
          return samples === undefined
            ? receipt.start <= t && policy.qualifies(receipt, undefined)
            : samples.some(
                (sample: IAutoMovieContactReceipt.ISample): boolean =>
                  sample.start <= t && policy.qualifies(receipt, sample),
              );
        }));
    return {
      target: released
        ? releasePhysicalTrackingTarget(target)
        : target,
      released,
    };
  };
}
