import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmLawInputs,
  IAutoMovieHumanArmScye,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanHandConstruction,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandScales,
} from "@automovie/interface";

import { AutoMovieHumanHandConstruction } from "../../../generation/hand/palm/AutoMovieHumanHandConstruction";
import "../../../generation/hand/palm/AutoMovieHumanHandEvents";
import "../../../generation/hand/palm/AutoMovieHumanHandSide";
import type { IHumanHandTerminals } from "../../hand/hand-construction/IHumanHandTerminals";
import { humanHandSideSided } from "../../hand/hand-side/humanHandSideSided";
import { HUMAN_ARM_BONES_ACROMION } from "../arm-bones/HUMAN_ARM_BONES_ACROMION";
import { humanArmLawCentreOf } from "../arm-law/humanArmLawCentreOf";
import { humanArmLawPrepare } from "../arm-law/humanArmLawPrepare";
import { humanArmLayersOf } from "../arm-layers/humanArmLayersOf";
import { humanArmScyeOf } from "../arm-scye/humanArmScyeOf";
import { humanArmShoulderGlenohumeral } from "../arm-shoulder/humanArmShoulderGlenohumeral";
import type { IHumanArmConstructionLimb } from "./IHumanArmConstructionLimb";
import { humanArmConstructionElbowOf } from "./humanArmConstructionElbowOf";

/**
 * One side: the law and the hand in the left frame, and from them the
 * chains in their bone frames, the poles and the landmarks, reflected for the
 * right side.
 * Parameter calibration: Calibration holding the shoulders.
 * Parameter inputs: Lengths and tapes.
 * Parameter side: Side.
 * Parameter skeleton: The bind skeleton, if any.
 * Parameter lofted: Whether to build the chains; the skeleton needs only bones.
 * Returns: The side's chains, poles and landmarks.
 */
export function humanArmConstructionLimb(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanArmConstruction.IInputs,
  form: IAutoMovieHumanHandForm,
  side: "left" | "right",
  skeleton?: readonly IAutoMovieHumanCalibrationBone[],
  lofted: boolean = true,
  terminals?: IHumanHandTerminals,
): IHumanArmConstructionLimb {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const ring: IAutoMovieHumanArmScye.IRing = humanArmScyeOf(calibration, side);
  const elbow: AutoMovieVector3Tuple | undefined = humanArmConstructionElbowOf(
    skeleton,
    side,
    sign,
  );

  // The arm stands on the trunk's glenohumeral centre, the one the
  // shoulders' arm arc is built about, so the arm's tube and the arc share
  // their axis; a calibration without a generated trunk reads it off the
  // shoulders' skin.
  const centre: AutoMovieVector3Tuple =
    calibration.trunk !== undefined
      ? [...calibration.trunk.glenohumeral]
      : humanHandSideSided(
          humanArmShoulderGlenohumeral(calibration, side, inputs.upper),
          sign,
        );
  const lawInputs: IAutoMovieHumanArmLawInputs.IInputs = {
    ...inputs,
    acromionProjection:
      calibration.trunk === undefined
        ? HUMAN_ARM_BONES_ACROMION * inputs.upper
        : calibration.trunk.shoulder[1] - calibration.trunk.glenohumeral[1],
  };
  const placed: AutoMovieVector3Tuple = humanArmLawCentreOf(
    centre,
    lawInputs,
    elbow,
  );
  // The hand's trials change the wrist tape and heel, while each trial uses
  // the same placed arm, walk, section shape and unit hulls.
  const makeArm: (scales: IAutoMovieHumanHandScales) => IAutoMovieHumanArmLaw =
    humanArmLawPrepare(ring, lawInputs, form, placed);
  const built: IAutoMovieHumanHandConstruction.IBuilt<IAutoMovieHumanArmLaw> =
    AutoMovieHumanHandConstruction.build<IAutoMovieHumanArmLaw>(
      {
        calibration,
        side,
        given: inputs[side],
        circumference: inputs.circumference,
        wristTape: inputs.wrist,
        makeArm,
        lofted,
      },
      form,
      terminals,
    );
  const landmarks: IAutoMovieHumanArmConstruction.IBones = {
    elbow: humanHandSideSided(built.law.elbow, sign),
    crease: humanHandSideSided(built.law.crease, sign),
    length: built.measures.length,
    thumb: built.thumb,
    digits: built.lines,
  };
  if (!lofted) return { chains: [], poles: [], nails: [], bones: landmarks };

  return {
    chains: [
      humanArmLayersOf(built.law, side, sign),
      ...built.digits.slice(0, 1),
      built.palm!,
      ...built.digits.slice(1),
    ],
    poles: built.poles,
    nails: built.nails,
    bones: landmarks,
  };
}
