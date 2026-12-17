import type {
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanNailWindow,
  IAutoMovieHumanPair,
  IAutoMovieHumanSurfacePole,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import "../../../generation/hand/palm/AutoMovieHumanHandEvents";
import "../../../generation/hand/palm/AutoMovieHumanHandSide";
import type { IHumanHandTerminals } from "../../hand/hand-construction/IHumanHandTerminals";
import { humanHandEvents } from "../../hand/hand-events/humanHandEvents";
import { humanHandForm } from "../../hand/hand-form/humanHandForm";
import type { IHumanArmConstructionLimb } from "./IHumanArmConstructionLimb";
import { humanArmConstructionLimb } from "./humanArmConstructionLimb";

/**
 * Calibration with both arms and hands, their events and poles added.
 *
 * @param calibration Calibration holding the trunk's shoulders.
 * @param inputs Lengths and tapes in calibration millimetres.
 * @param skeleton The bind skeleton the arms are lofted on: each arm's bones
 *   are moved so its elbow centre stands at the skeleton's elbow. Absent,
 *   they stand on the glenohumeral centre.
 * @returns The calibration with the arms and hands.
 */
export function humanArmConstructionAdd(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanArmConstruction.IInputs,
  skeleton?: readonly IAutoMovieHumanCalibrationBone[],
  hands?: Partial<IAutoMovieHumanPair<IHumanHandTerminals>>,
): IAutoMovieHumanBodyCalibration {
  const form: IAutoMovieHumanHandForm = humanHandForm();
  const limbs: IHumanArmConstructionLimb[] = (["left", "right"] as const).map(
    (side: "left" | "right"): IHumanArmConstructionLimb =>
      humanArmConstructionLimb(
        calibration,
        inputs,
        form,
        side,
        skeleton,
        true,
        hands?.[side],
      ),
  );

  return {
    ...calibration,
    chains: [
      ...calibration.chains,
      ...limbs.flatMap((l: IHumanArmConstructionLimb): IAutoMovieLoftChain[] => l.chains),
    ],
    events: [...calibration.events, ...humanHandEvents(form)],
    poles: [
      ...calibration.poles,
      ...limbs.flatMap((
        l: IHumanArmConstructionLimb,
      ): IAutoMovieHumanSurfacePole[] => l.poles),
    ],
    nails: [
      ...(calibration.nails ?? []),
      ...limbs.flatMap((
        l: IHumanArmConstructionLimb,
      ): IAutoMovieHumanNailWindow[] => l.nails),
    ],
  };
}
