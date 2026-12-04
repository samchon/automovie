import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmConstruction,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmLawInputs,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanArmScye,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanHandConstruction,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanNailWindow,
  IAutoMovieHumanSurfacePole,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { AutoMovieHumanArmBones } from "./AutoMovieHumanArmBones";
import { AutoMovieHumanArmLaw } from "./AutoMovieHumanArmLaw";
import { AutoMovieHumanArmLayers } from "./AutoMovieHumanArmLayers";
import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieHumanArmScye } from "./AutoMovieHumanArmScye";
import { AutoMovieHumanArmShoulder } from "./AutoMovieHumanArmShoulder";
import { AutoMovieHumanHandConstruction } from "./AutoMovieHumanHandConstruction";
import "./AutoMovieHumanHandEvents";
import { AutoMovieHumanHandForm } from "./AutoMovieHumanHandForm";
import "./AutoMovieHumanHandSide";
import { AutoMovieHumanArmConstructionData } from "../internal/arm/AutoMovieHumanArmConstructionData";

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
   * @returns The calibration with the arms and hands.
   */
  export function add(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanArmConstruction.IInputs,
    skeleton?: readonly IAutoMovieHumanCalibrationBone[],
  ): IAutoMovieHumanBodyCalibration {
    const form: IAutoMovieHumanHandForm = AutoMovieHumanHandForm.form();
    const limbs: ILimb[] = (["left", "right"] as const).map(
      (side: "left" | "right"): ILimb =>
        limb(calibration, inputs, form, side, skeleton),
    );

    return {
      ...calibration,
      chains: [
        ...calibration.chains,
        ...limbs.flatMap((l: ILimb): IAutoMovieLoftChain[] => l.chains),
      ],
      events: [
        ...calibration.events,
        ...AutoMovieHumanArmConstructionData.events(form),
      ],
      poles: [
        ...calibration.poles,
        ...limbs.flatMap((l: ILimb): IAutoMovieHumanSurfacePole[] => l.poles),
      ],
      nails: [
        ...(calibration.nails ?? []),
        ...limbs.flatMap((l: ILimb): IAutoMovieHumanNailWindow[] => l.nails),
      ],
    };
  }

  /**
   * Whether a chain belongs to an arm.
   *
   * @param name Chain name.
   * @returns Whether the arm's construction owns it.
   */
  export function owns(name: string): boolean {
    return OWNED.test(name);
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
    function line(w: readonly number[]): number {
      return (w[0]! + w[1]! * stature + w[2]! * tape) * scale;
    }
    const prior: IAutoMovieHumanArmPrior.IExpected =
      AutoMovieHumanArmPrior.PRIOR.expected;

    return {
      length: line(prior.length),
      palm: line(prior.palm),
      breadth: line(prior.breadth),
      thumb: line(prior.thumb),
    };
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
  ): Record<"left" | "right", IAutoMovieHumanArmConstruction.IBones> {
    const form: IAutoMovieHumanHandForm = AutoMovieHumanHandForm.form();
    return {
      left: limb(calibration, inputs, form, "left", undefined, false).bones,
      right: limb(calibration, inputs, form, "right", undefined, false).bones,
    };
  }

  /*
   * Chains an arm owns.
   */
  const OWNED: RegExp = /^(arm|hand|thumb|finger)\./;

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
  function limb(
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
        : AutoMovieHumanArmConstructionData.sided(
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
      elbow: AutoMovieHumanArmConstructionData.sided(built.law.elbow, sign),
      crease: AutoMovieHumanArmConstructionData.sided(built.law.crease, sign),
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

  /*
   * A side's elbow from a skeleton, in the left frame.
   * Parameter skeleton: The bind skeleton, if any.
   * Parameter side: Side.
   * Parameter sign: 1 for the left, -1 for the right.
   * Returns: The elbow, or undefined without a skeleton.
   */
  function elbowOf(
    skeleton: readonly IAutoMovieHumanCalibrationBone[] | undefined,
    side: "left" | "right",
    sign: 1 | -1,
  ): AutoMovieVector3Tuple | undefined {
    if (skeleton === undefined) return undefined;
    const bone: IAutoMovieHumanCalibrationBone | undefined = skeleton.find(
      (b: IAutoMovieHumanCalibrationBone): boolean =>
        b.bone === `${side}LowerArm`,
    );
    if (bone === undefined)
      throw new Error(`The skeleton lacks the ${side} elbow`);
    return AutoMovieHumanArmConstructionData.sided(bone.position, sign);
  }

  /*
   * One side's chains, poles and bone landmarks.
   */
  interface ILimb {
    /*
     * The arm's, palm's and digits' chains.
     */
    chains: IAutoMovieLoftChain[];

    /*
     * The digits' poles.
     */
    poles: IAutoMovieHumanSurfacePole[];

    /*
     * The digits' nail plates.
     */
    nails: IAutoMovieHumanNailWindow[];

    /*
     * The bone landmarks.
     */
    bones: IAutoMovieHumanArmConstruction.IBones;
  }
}
