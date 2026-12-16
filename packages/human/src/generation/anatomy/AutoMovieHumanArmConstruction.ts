import type {
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanArmConstructionAdd } from "../../internal/arm/arm-construction/humanArmConstructionAdd";
import { humanArmConstructionBones } from "../../internal/arm/arm-construction/humanArmConstructionBones";
import { humanArmConstructionExpected } from "../../internal/arm/arm-construction/humanArmConstructionExpected";
import { humanArmConstructionOwns } from "../../internal/arm/arm-construction/humanArmConstructionOwns";
import type { IHumanHandTerminals } from "../../internal/hand/hand-construction/IHumanHandTerminals";

/**
 * Both arms and hands composed from their pieces, by one construction on the
 * left side and a reflection, each part lofted in its own bone frame. This
 * file only composes.
 *
 * The arm's law (`AutoMovieHumanArmLaw`) stands the bones on the glenohumeral
 * centre the trunk's shoulders give (`AutoMovieHumanArmShoulder`), walks them
 * and builds the tube of the arm's spans about the walk; its section planes run
 * from the hand's heel to the trunk's level ring, the arm's scye
 * (`AutoMovieHumanArmScye`), and the chain is cut by them
 * (`AutoMovieHumanArmLayers`). The skeleton reads the elbow and crease of the
 * same law ({@link bones}), and the arm is then lofted on the skeleton, its
 * bones moved so the elbow centre stands at the skeleton's elbow.
 *
 * The hand is composed by its own pieces (`AutoMovieHumanHandConstruction`):
 * its form's crease centre stands on the forearm's wrist, its heel from the
 * crease to the thumb's branch is its own piece (`AutoMovieHumanHandHeel`), and
 * its scales are solved at their measures' sites with the arm rebuilt for every
 * scale it tries. Reflection reverses phase: the right side's point at phase t
 * is the mirror of the left's at -t, and its frames are the mirror of the
 * left's with `v` turned over.
 */
export namespace AutoMovieHumanArmConstruction {
  /**
   * Calibration with both arms and hands, their events and poles added.
   *
   * @param calibration Calibration holding the trunk's shoulders.
   * @param inputs Lengths and tapes in calibration millimetres.
   * @param skeleton The bind skeleton the arms are lofted on: each arm's bones
   *   are moved so its elbow centre stands at the skeleton's elbow. Absent,
   *   they stand on the glenohumeral centre.
   * @param hands Independent terminal measurements in each hand's left frame.
   * @returns The calibration with the arms and hands.
   */
  export function add(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanArmConstruction.IInputs,
    skeleton?: readonly IAutoMovieHumanCalibrationBone[],
    hands?: Partial<IAutoMovieHumanPair<IHumanHandTerminals>>,
  ): IAutoMovieHumanBodyCalibration {
    return humanArmConstructionAdd(calibration, inputs, skeleton, hands);
  }

  /**
   * Whether a chain belongs to an arm.
   *
   * @param name Chain name.
   * @returns Whether the arm's construction owns it.
   */
  export function owns(name: string): boolean {
    return humanArmConstructionOwns(name);
  }

  /**
   * Hand measures of a person whose hands are not measured, world
   * millimetres: lines in `[1, stature, hand tape]`.
   *
   * @param stature Stature, mm.
   * @param tape Hand tape, mm.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The hand's measures.
   */
  export function expected(
    stature: number,
    tape: number,
    scale: number,
  ): IAutoMovieHumanHandMeasures {
    return humanArmConstructionExpected(stature, tape, scale);
  }

  /**
   * Both arms' bone landmarks from the shoulder rings and the inputs, before
   * the arms are lofted: the same law, crease, joints and digit lines the skin
   * is built on.
   *
   * @param calibration Calibration holding `upper` and its event.
   * @param inputs Lengths in calibration millimetres.
   * @returns Each side's landmarks.
   */
  export function bones(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanArmConstruction.IInputs,
    hands?: Partial<IAutoMovieHumanPair<IHumanHandTerminals>>,
  ): Record<"left" | "right", IAutoMovieHumanArmConstruction.IBones> {
    return humanArmConstructionBones(calibration, inputs, hands);
  }
}
