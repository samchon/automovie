import type { AutoMovieVector3Tuple, IAutoMovieHumanArmConstruction, IAutoMovieHumanArmLaw, IAutoMovieHumanArmLawInputs, IAutoMovieHumanArmScye, IAutoMovieHumanBodyCalibration, IAutoMovieHumanCalibrationBone, IAutoMovieHumanHandConstruction, IAutoMovieHumanHandForm, IAutoMovieHumanHandScales } from "@automovie/interface";
import { AutoMovieHumanArmBones } from "../../../generation/AutoMovieHumanArmBones";
import { AutoMovieHumanArmLaw } from "../../../generation/AutoMovieHumanArmLaw";
import { AutoMovieHumanArmLayers } from "../../../generation/AutoMovieHumanArmLayers";
import { AutoMovieHumanArmScye } from "../../../generation/AutoMovieHumanArmScye";
import { AutoMovieHumanArmShoulder } from "../../../generation/AutoMovieHumanArmShoulder";
import { AutoMovieHumanHandConstruction } from "../../../generation/AutoMovieHumanHandConstruction";
import "../../../generation/AutoMovieHumanHandEvents";
import "../../../generation/AutoMovieHumanHandSide";
import { sideHumanArmPoint } from "../AutoMovieHumanArmConstructionData";

import { elbowOf } from "./elbowOf";
import type { ILimb } from "./ILimb";

/*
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
export function limb(
  calibration: IAutoMovieHumanBodyCalibration,
  inputs: IAutoMovieHumanArmConstruction.IInputs,
  form: IAutoMovieHumanHandForm,
  side: "left" | "right",
  skeleton?: readonly IAutoMovieHumanCalibrationBone[],
  lofted: boolean = true,
): ILimb {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const ring: IAutoMovieHumanArmScye.IRing = AutoMovieHumanArmScye.of(
    calibration,
    side,
  );
  const elbow: AutoMovieVector3Tuple | undefined = elbowOf(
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
      : sideHumanArmPoint(
          AutoMovieHumanArmShoulder.glenohumeral(
            calibration,
            side,
            inputs.upper,
          ),
          sign,
        );
  const lawInputs: IAutoMovieHumanArmLawInputs.IInputs = {
    ...inputs,
    acromionProjection:
      calibration.trunk === undefined
        ? AutoMovieHumanArmBones.ACROMION * inputs.upper
        : calibration.trunk.shoulder[1] - calibration.trunk.glenohumeral[1],
  };
  const placed: AutoMovieVector3Tuple = AutoMovieHumanArmLaw.centreOf(
    centre,
    lawInputs,
    elbow,
  );
  // The hand's trials change the wrist tape and heel, while each trial uses
  // the same placed arm, walk, section shape and unit hulls.
  const makeArm: (scales: IAutoMovieHumanHandScales) => IAutoMovieHumanArmLaw =
    AutoMovieHumanArmLaw.prepare(ring, lawInputs, form, placed);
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
    );
  const landmarks: IAutoMovieHumanArmConstruction.IBones = {
    elbow: sideHumanArmPoint(built.law.elbow, sign),
    crease: sideHumanArmPoint(built.law.crease, sign),
    length: built.measures.length,
    thumb: built.thumb,
    digits: built.lines,
  };
  if (!lofted) return { chains: [], poles: [], nails: [], bones: landmarks };

  return {
    chains: [
      AutoMovieHumanArmLayers.of(built.law, side, sign),
      ...built.digits.slice(0, 1),
      built.palm!,
      ...built.digits.slice(1),
    ],
    poles: built.poles,
    nails: built.nails,
    bones: landmarks,
  };
}
