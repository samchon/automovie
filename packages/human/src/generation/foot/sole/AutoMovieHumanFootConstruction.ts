import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanFootBones,
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import { humanFootConstructionAdd } from "../../../internal/foot/foot-construction/humanFootConstructionAdd";
import { humanFootConstructionBones } from "../../../internal/foot/foot-construction/humanFootConstructionBones";
import { humanFootConstructionExpected } from "../../../internal/foot/foot-construction/humanFootConstructionExpected";
import { humanFootConstructionOwns } from "../../../internal/foot/foot-construction/humanFootConstructionOwns";
import type { IHumanRayPlates } from "../../../internal/limbs/nails/IHumanRayPlates";

/**
 * Both feet generated from foot length, foot breadth and lateral malleolus
 * height by one construction in the left foot's frame and a declared
 * reflection ({@link AutoMovieHumanFootReflection}); each side takes its own
 * dimensions into the same construction.
 *
 * This module only composes the foot's pieces, each in its own file under
 * `./foot`:
 *
 * - {@link AutoMovieHumanFootBones}: the anatomical centres, before any skin,
 *   which {@link bones} hands to the skeleton.
 * - {@link AutoMovieHumanFootFan}: the body's section planes.
 * - `AutoMovieHumanFootGuide`: the five guides, each owning its junction's jet.
 * - {@link AutoMovieHumanFootBody}: each section from the dorsal arcs, the
 *   lateral border's plantar piece, the sole's contact and the medial arch.
 * - {@link AutoMovieHumanFootMalleolus}: the malleoli's relief windows.
 * - {@link AutoMovieHumanFootBodyChain}: the body's chain to the ankle ring.
 * - {@link AutoMovieHumanFootWebRing}: the ring the toes leave through the
 *   webs' surface (`AutoMovieHumanBodyWeb`, event `web: true`).
 * - {@link AutoMovieHumanFootToeSpan}, `AutoMovieHumanFootToeSection` and
 *   {@link AutoMovieHumanFootToeChain}: each toe on its line.
 *
 * The ankle centre stands at the origin here; the stance belongs to
 * `AutoMovieHumanLegConstruction.stand`.
 */
export namespace AutoMovieHumanFootConstruction {
  /**
   * Add the two feet with their own nail windows.
   *
   * @param nails Length and breadth shares determine each window. Index zero
   *   is the hallux. Missing measurements use the plate conventions.
   */
  export function add(
    calibration: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanFootConstruction.IInputs,
    nails?: Partial<IAutoMovieHumanPair<IHumanRayPlates>>,
  ): IAutoMovieHumanBodyCalibration {
    return humanFootConstructionAdd(calibration, inputs, nails);
  }

  /**
   * Both sides' anatomical centres, in the frame the chains are built in.
   *
   * @param inputs Dimensions in calibration millimetres.
   */
  export function bones(
    inputs: IAutoMovieHumanFootConstruction.IInputs,
  ): Record<"left" | "right", IAutoMovieHumanFootBones.IBones> {
    return humanFootConstructionBones(inputs);
  }

  /**
   * Dimensions of a person whose feet are not measured: ANSUR II's women's and
   * men's foot length over stature, breadth over length and lateral malleolus
   * line, mixed by the masculine-feminine control (+1 feminine, -1 masculine).
   *
   * @param stature Stature in world millimetres.
   * @param sex Masculine-feminine control.
   * @param scale Calibration millimetres per world millimetre.
   */
  export function expected(
    stature: number,
    sex: number,
    scale: number,
  ): IAutoMovieHumanFootFrame.IDimensions {
    return humanFootConstructionExpected(stature, sex, scale);
  }

  /** Whether a chain belongs to a foot. */
  export function owns(name: string): boolean {
    return humanFootConstructionOwns(name);
  }
}
