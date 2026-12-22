import type {
  AutoMovieHumanSex,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieLoftContract,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanShoulderDatumCreate } from "../../arm/shoulder-datum/humanShoulderDatumCreate";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadInputsOf } from "../../head/head-inputs/humanHeadInputsOf";
import { humanHeadPoseCreate } from "../../head/head-pose/humanHeadPoseCreate";
import { humanHeadSourceAxisOf } from "../../head/head-source-axis/humanHeadSourceAxisOf";
import { humanLimbRestCreate } from "../../kinematics/limb-rest/humanLimbRestCreate";
import { humanNeckSeatCreate } from "../../neck/neck-seat/humanNeckSeatCreate";
import { humanNeckSourceOf } from "../../neck/neck-source/humanNeckSourceOf";
import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";
import { humanBodyBoxDiagnose } from "../body-box/humanBodyBoxDiagnose";
import { humanBodyLawLimbInputs } from "../body-law/humanBodyLawLimbInputs";
import { humanTrunkInputsOf } from "./humanTrunkInputsOf";

/**
 * Resolve one person's head, trunk and limb measurements, with the placements
 * that several joints share. Each placement is computed on its first request.
 */
export function humanBodySourcesCreate(
  definition: IHumanBodyDefinition,
): IAutoMovieHumanBodySources.IOriginal {
  const { params, measures } = definition;
  const limbs: IAutoMovieHumanBodyLaw.ILimbInputs = humanBodyLawLimbInputs(definition);
  const legs: IAutoMovieHumanLegConstruction.IInputs = limbs.legs;
  const headInputs: IAutoMovieHumanHeadInputs = humanHeadInputsOf(
    params,
    measures,
    legs.sex,
    legs.fat,
    humanHeadAnatomyResolve(params, measures),
  );
  const trunkInputs: IAutoMovieHumanTrunkInputs = humanTrunkInputsOf(params, legs, measures);
  const sex: AutoMovieHumanSex = measures.sex;
  const scale: number = legs.scale;
  const stature: number =
    (headInputs.height - headInputs.head.height) * scale +
    headInputs.head.height * scale;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...humanBodyBoxDiagnose(measures),
  ];

  let placed: ReturnType<IAutoMovieHumanBodySources.IOriginal["common"]> | undefined;
  function common(): ReturnType<IAutoMovieHumanBodySources.IOriginal["common"]> {
    if (placed !== undefined) return placed;
    const neckSource = humanNeckSourceOf(headInputs, scale);
    const pose = humanHeadPoseCreate(headInputs, sex, neckSource);
    if (!pose.success) return (placed = pose);
    const curves = pose.value.neck.layout.neck.curves;
    if (curves === undefined)
      throw new Error("The neck layout has no centre and radius curves.");
    const stations: number[] = [neckSource.bottom[1], stature];
    placed = {
      success: true,
      value: {
        neckSource,
        pose: pose.value,
        axis: humanHeadSourceAxisOf(
          {
            x: curves.centre,
            y: {
              knots: stations.map(
                (station: number, i: number): IAutoMovieViewPart.IKnot => ({
                  site: `neck.axis.${i}`,
                  station,
                  value: station,
                }),
              ),
            },
            z: {
              knots: stations.map(
                (station: number, i: number): IAutoMovieViewPart.IKnot => ({
                  site: `neck.zero.${i}`,
                  station,
                  value: 0,
                }),
              ),
            },
          },
          [1, 0, 0],
          [0, 0, 1],
        ),
      },
    };
    return placed;
  }

  let seat: ReturnType<IAutoMovieHumanBodySources.IOriginal["neckSeat"]> | undefined;
  function neckSeat(): ReturnType<IAutoMovieHumanBodySources.IOriginal["neckSeat"]> {
    if (seat !== undefined) return seat;
    const shared = common();
    if (!shared.success) return (seat = shared);
    return (seat = humanNeckSeatCreate(
      shared.value.pose.neck.layout.neck.curves!,
      shared.value.neckSource.bottom[1],
    ));
  }

  let rests: IAutoMovieHumanLimbRest.IOutput | undefined;
  function limbRest(): IAutoMovieHumanLimbRest.IOutput {
    return (rests ??= humanLimbRestCreate({
      stature,
      arms: limbs.arms,
      feet: limbs.feet,
      legs,
      sex,
      diagnostics,
      shoulder: (): IAutoMovieResult<IAutoMovieHumanLimbRest.IShoulder, IAutoMovieGeometryError, null> => {
        const neck = neckSeat();
        return neck.success
          ? { success: true, value: humanShoulderDatumCreate(trunkInputs, stature, neck.value.side) }
          : neck;
      },
    }));
  }

  return {
    params,
    limbs,
    headInputs,
    trunkInputs,
    stature,
    diagnostics,
    common,
    neckSeat,
    limbRest,
  };
}
