import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmLawInputs,
  IAutoMovieHumanArmScye,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandScales,
} from "@automovie/interface";

import { humanArmLawCentreOf } from "../../internal/arm/arm-law/humanArmLawCentreOf";
import { humanArmLawPrepare } from "../../internal/arm/arm-law/humanArmLawPrepare";

/**
 * The arm's law of one side: its bones, walk and tube from the arm's pieces,
 * and the family of section planes the chain is cut by.
 *
 * The bones stand on the glenohumeral centre at their published definitions
 * (`AutoMovieHumanArmBones`), the walk on the bones turns at the elbow over a
 * length scaled by the elbow's radius (`AutoMovieHumanArmAxis`), and the tube
 * about the walk is the spans' guides, sectors and girth knots
 * (`AutoMovieHumanArmPieces`, `AutoMovieHumanArmGuides`, `AutoMovieHumanArmGirth`,
 * `AutoMovieHumanArmTube`), each girth input honoured at its site. The parameter
 * is the hand's station `-a` up to the wrist crease, where the hand's heel
 * piece takes over (`AutoMovieHumanHandHeel`), and past it the walk's distance
 * back toward the shoulder, so it rises from the hand to the shoulder; the
 * planes turn from the hand's axis onto the forearm's over `WRIST_TURN`. The
 * arm's own square sections end one scye radius down the walk from the trunk's
 * level ring, and the root strip (`AutoMovieHumanLimbRootStrip`) carries the
 * skin from there to the ring, its parameter running on as the strip's mean
 * chord.
 */
export namespace AutoMovieHumanArmLaw {
  /**
   * The glenohumeral centre the bones stand on: the given centre, moved so the
   * elbow centre stands at a skeleton's elbow when one is given, the bones'
   * lengths and directions kept. Two calls that place the bones alike build
   * the same law.
   *
   * @param centre The glenohumeral centre.
   * @param inputs Lengths.
   * @param elbow The skeleton's elbow, if any.
   * @returns The placed centre.
   */
  export function centreOf(
    centre: AutoMovieVector3Tuple,
    inputs: IAutoMovieHumanArmLawInputs.IInputs,
    elbow?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanArmLawCentreOf(centre, inputs, elbow);
  }

  /**
   * The law of one side, left frame.
   *
   * @param ring The arm's scye on the trunk.
   * @param inputs Lengths and tapes.
   * @param shape The hand form.
   * @param centre The glenohumeral centre, where the bones start.
   * @param elbow The skeleton's elbow; the bones are moved so the elbow centre stands there. Absent, they stand on the centre.
   * @returns The laws for successive hand scales on this placed arm.
   */
  export function prepare(
    ring: IAutoMovieHumanArmScye.IRing,
    inputs: IAutoMovieHumanArmLawInputs.IInputs,
    shape: IAutoMovieHumanHandForm,
    centre: AutoMovieVector3Tuple,
    elbow?: AutoMovieVector3Tuple,
  ): (hand: IAutoMovieHumanHandScales) => IAutoMovieHumanArmLaw {
    return humanArmLawPrepare(ring, inputs, shape, centre, elbow);
  }
}
