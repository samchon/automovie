import type {
  IAutoMoviePhysicalCoupledTargetFit,
  IAutoMoviePoses,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalCoupledTargetError } from "../../physics/AutoMovieEnginePhysicalCoupledTargetError";
import { preparePlanPhysicalCoupledTargets } from "./preparePlanPhysicalCoupledTargets";

/**
 * Fit the declared members against one scene snapshot. Failure carries the
 * interval's named report and publishes no motor goals.
 */
export function prepareFitPhysicalCoupledTargetGroup(
  interval: IAutoMoviePhysicalCoupledTargetFit.IInterval,
  fixed: Parameters<typeof preparePlanPhysicalCoupledTargets>[0],
  admission: Parameters<typeof preparePlanPhysicalCoupledTargets>[2],
): (
  moment: Parameters<ReturnType<typeof preparePlanPhysicalCoupledTargets>>[0],
) => IFitPhysicalCoupledTargetGroupResult {
  const frame: IAutoMoviePhysicalCoupledTargetFit.IInterval = {
    step: interval.step,
    group: interval.group,
    members: interval.members,
  };
  const plan: ReturnType<typeof preparePlanPhysicalCoupledTargets> =
    preparePlanPhysicalCoupledTargets(fixed, interval.members, admission);
  return (input) => {
    const active: string[] = input.members.map(
      (member: (typeof input.members)[number]): string => member.body,
    );
    if (
      active.length !== interval.members.length ||
      active.some((body, index) => active.indexOf(body) !== index) ||
      interval.members.some((body: string): boolean => !active.includes(body))
    )
      throw new AutoMovieEnginePhysicalCoupledTargetError({
        ...frame,
        kind: "refused",
        reason: "membership",
        detail: "The active targets differ from the admitted group.",
      });
    const result: ReturnType<typeof plan> = plan(input);
    if (result.kind !== "converged")
      throw new AutoMovieEnginePhysicalCoupledTargetError({
        ...frame,
        ...result,
      });
    const { targets, ...fit } = result;
    return { targets, report: { ...frame, ...fit } };
  };
}

interface IFitPhysicalCoupledTargetGroupResult {
  targets: Readonly<Record<string, IAutoMoviePoses>>;
  report: IAutoMoviePhysicalCoupledTargetFit.IConverged;
}
