import type {
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalSupportPatch,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import type { IPhysicalBalanceStepPair } from "./IPhysicalBalanceStepPair";

/** Attach both planned feet to the recovery result. */

export function preparePhysicalBalancePairResult(
  scope: AutoMovieCorePhysicalBalance.IAssessment,
): (
  lead: IAutoMoviePhysicalSupportPatch,
  partner: IAutoMoviePhysicalSupportPatch,
  planned: IPhysicalBalanceStepPair,
) => IAutoMoviePhysicalBalance.IResult {
  const {
    input,
    result,
    timing,
  }: AutoMovieCorePhysicalBalance.IAssessment = scope;
  return (lead, partner, planned) => {
    return {
      ...result,
      state: "recovery",
      step: {
        bone: lead.bone,
        target: {
          x: lead.position.x + planned.travel.x,
          y: input.floor,
          z: lead.position.z + planned.travel.z,
        },
        ...(timing
          ? {
              duration: planned.seconds,
              viable: planned.viable,
              violation: planned.violation,
            }
          : {}),
        pair: {
          bone: partner.bone,
          target: {
            x: partner.position.x + planned.travel.x,
            y: input.floor,
            z: partner.position.z + planned.travel.z,
          },
        },
      },
    };
  };
}
