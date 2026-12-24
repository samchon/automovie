import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanSkeletonLaw,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanShoulderDatumCreate } from "../../arm/shoulder-datum/humanShoulderDatumCreate";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { humanLimbRestCreate } from "../../kinematics/limb-rest/humanLimbRestCreate";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyBoxDiagnose } from "../body-box/humanBodyBoxDiagnose";
import { humanBodyLawLimbInputs } from "../body-law/humanBodyLawLimbInputs";

/**
 * Resolve one person's body, head and limb measurements, with the placements
 * that several joints share. The limbs are placed on their first request.
 */
export function humanBodySourcesCreate(
  definition: IHumanBodyDefinition,
): IAutoMovieHumanBodySources.IOriginal {
  const { params, measures } = definition;
  const { stature } = measures;
  const limbs: IAutoMovieHumanBodyLaw.ILimbInputs = humanBodyLawLimbInputs(
    definition,
  );
  const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(
    params,
    measures,
  );
  const headJoints: IAutoMovieHumanSkeletonLaw.IHead = humanHeadJointsOf(
    measures,
    head,
  );
  const shoulder: IAutoMovieHumanLimbRest.IShoulder =
    humanShoulderDatumCreate(measures, headJoints.neck);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...humanBodyBoxDiagnose(measures),
  ];

  let rests: IAutoMovieHumanLimbRest.IOutput | undefined;
  function limbRest(): IAutoMovieHumanLimbRest.IOutput {
    return (rests ??= humanLimbRestCreate({
      stature,
      arms: limbs.arms,
      feet: limbs.feet,
      legs: limbs.legs,
      sex: measures.sex,
      diagnostics,
      shoulder,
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
