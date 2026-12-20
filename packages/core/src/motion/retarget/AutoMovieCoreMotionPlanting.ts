import type {
  IAutoMovieContactMask,
  IAutoMovieFootPlant,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePinStanceTargets,
  IAutoMoviePlantStanceFeet,
  IAutoMoviePlantedFeet,
  IAutoMovieRekeyPlantedFeet,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { plantingAssemblePlantedFeet } from "../../internal/motion-planting/plantingAssemblePlantedFeet";
import { plantingPrepareContactMask } from "../../internal/motion-planting/plantingPrepareContactMask";
import { plantingPreparePinStanceTargets } from "../../internal/motion-planting/plantingPreparePinStanceTargets";
import { plantingPreparePlantStanceFeet } from "../../internal/motion-planting/plantingPreparePlantStanceFeet";
import { plantingPrepareRekeyPlantedFeet } from "../../internal/motion-planting/plantingPrepareRekeyPlantedFeet";

/** Public operations for detecting and correcting planted-foot contacts. */
export namespace AutoMovieCoreMotionPlanting {
  /** Assemble corrected keyframes and stance metadata around the source clip. */
  export function assemblePlantedFeet(
    motion: IAutoMovieMotion,
    keyframes: IAutoMovieKeyframe[],
    plants: IAutoMovieFootPlant[],
  ): IAutoMoviePlantedFeet {
    return plantingAssemblePlantedFeet(motion, keyframes, plants);
  }

  /**
   * Prepare an effector's contact, which classifies each resolved sample as
   * stance when its model-frame Y is at or below sampled ground plus nonnegative
   * tolerance. Missing effectors are false; callback exceptions propagate.
   */
  export function prepareContactMask(
    props: Omit<IAutoMovieContactMask.IProps, "resolved">,
  ): (resolved: IAutoMovieContactMask.IProps["resolved"]) => boolean[] {
    return plantingPrepareContactMask(props);
  }

  /**
   * Prepare legs on a clock and a ground, which group each leg's stance into inclusive runs and assign one fixed model-frame
   * contact per run. On a timed support change, the prior target survives while
   * it remains supported at the same height. A run beginning at frame zero
   * resumes an authoritative opening target; otherwise its first foot supplies XZ
   * and sampled ground supplies Y. Parallel times/FK arrays are caller-admitted.
   *
   * A run entered from a swing sample records the foot's touchdown velocity: its
   * displacement from that sample to the run's first, over the step between
   * them. The record reuses the samples that detected the stance, so a footstep
   * is heard where and as fast as the planting saw it land.
   */
  export function preparePinStanceTargets(
    props: Omit<
      IAutoMoviePinStanceTargets.IProps,
      "resolved" | "openingTargets"
    >,
  ): PinStance {
    return plantingPreparePinStanceTargets(props);
  }

  /** The plants and targets of prepared legs, from their resolved samples. */
  export type PinStance = (
    resolved: IAutoMoviePinStanceTargets.IProps["resolved"],
    openingTargets?: IAutoMoviePinStanceTargets.IProps["openingTargets"],
  ) => IAutoMoviePinStanceTargets.IResult;

  /**
   * The planting props with an optional prepared rig.
   */
  export interface IPlantStanceFeetProps
    extends IAutoMoviePlantStanceFeet.IProps {
    /**
     * Explicit immutable snapshot of this exact rig and clinical tables; omitted
     * keeps full raw FK admission.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /**
   * Prepare a rig's planting on its ground, which samples an admitted motion on a
   * fixed clock plus any authored support boundaries. Detect finite model-frame stance contacts, pin each run and fit targeted leg
   * chains under the same clinical mappings and rig ROM. Unreachable or
   * constrained pins retain the best allowed pose and may leave residual contact
   * error. Opening plants resume authoritative targets during opening stance.
   */
  export function preparePlantStanceFeet(
    props: Omit<IPlantStanceFeetProps, "motion" | "openingPlants">,
  ): (
    motion: IAutoMovieMotion,
    openingPlants?: IPlantStanceFeetProps["openingPlants"],
  ) => IAutoMoviePlantedFeet {
    return plantingPreparePlantStanceFeet(props);
  }

  /**
   * The re-keying props with the optional shared FK reader and prepared rig.
   */
  export interface IRekeyPlantedFeetProps
    extends IAutoMovieRekeyPlantedFeet.IProps {

    /**
     * Optional immutable snapshot of this exact rig/topology/clinical tables.
     */
    poseResolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /**
   * Prepare a rig's re-keying, which emits one corrected keyframe per admitted parallel time/pose/target sample
   * using the same unchanged skeleton topology as stance detection. Only targeted
   * leg chains are fitted; roots, expressions and other joints persist, while the
   * prior corrected pose ranks equally accurate bend choices.
   */
  export function prepareRekeyPlantedFeet(
    props: Omit<IRekeyPlantedFeetProps, "times" | "poses" | "targets">,
  ): (
    samples: Pick<IRekeyPlantedFeetProps, "times" | "poses" | "targets">,
  ) => IAutoMovieKeyframe[] {
    return plantingPrepareRekeyPlantedFeet(props);
  }
}
