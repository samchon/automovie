import type { IAutoMovieHumanHeadIdentity, IAutoMovieLoftContract } from "@automovie/interface";

import { humanShoulderDatumCreate } from "../../arm/shoulder-datum/humanShoulderDatumCreate";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import type { IHumanLimbRest } from "../../kinematics/IHumanLimbRest";
import { humanLimbRestCreate } from "../../kinematics/limb-rest/humanLimbRestCreate";
import type { IHumanBodyLaw } from "../IHumanBodyLaw";
import type { IHumanBodySources } from "../IHumanBodySources";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyBoxDiagnose } from "../body-box/humanBodyBoxDiagnose";
import { humanBodyLawLimbInputs } from "../body-law/humanBodyLawLimbInputs";
import type { IHumanPosture } from "../posture/IHumanPosture";
import { diagnoseHumanPosture } from "../posture/diagnoseHumanPosture";
import { resolveHumanPosture } from "../posture/resolveHumanPosture";

/**
 * Resolve one person's body, head and limb measurements, with the placements
 * that several joints share. The limbs are placed on their first request.
 */
export function humanBodySourcesCreate(
  definition: IHumanBodyDefinition,
): IHumanBodySources.IOriginal {
  const { params, measures } = definition;
  const { stature } = measures;
  const posture: IHumanPosture = resolveHumanPosture(params.body.posture);
  const limbs: IHumanBodyLaw.ILimbInputs = humanBodyLawLimbInputs(
    definition,
  );
  const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(
    params,
    measures,
  );
  const headJoints: IHumanSkeletonLaw.IHead = humanHeadJointsOf(
    measures,
    head,
  );
  const shoulder: IHumanLimbRest.IShoulder =
    humanShoulderDatumCreate(measures, headJoints.neck);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...humanBodyBoxDiagnose(measures),
    ...diagnoseHumanPosture(posture, params.body.jointRanges),
  ];

  let rests: IHumanLimbRest.IOutput | undefined;
  function limbRest(): IHumanLimbRest.IOutput {
    return (rests ??= humanLimbRestCreate({
      arms: limbs.arms,
      feet: limbs.feet,
      legs: limbs.legs,
      sex: measures.sex,
      shoulder,
      hipForward: measures.hipForward,
      posture,
    }));
  }

  return {
    params,
    measures,
    head,
    limbs,
    stature,
    diagnostics,
    headJoints,
    shoulder,
    limbRest,
  };
}
