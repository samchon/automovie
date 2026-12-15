import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFingerBones,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandScales,
} from "@automovie/interface";

import { humanFingerBonesOf } from "../../../internal/digit/finger-bones/humanFingerBonesOf";

/**
 * A finger on its bones, from its knuckle to its tip.
 *
 * Its proximal phalanx leaves the knuckle toward the finger's root at the web,
 * flexed from the hand's axis by the bind's posture
 * (`AutoMovieHumanHandPosture.FINGERS`); the middle and distal phalanges turn
 * toward the palm by the posture's PIP and DIP angles. The finger runs its
 * web-to-tip length past its web (the more distal of its webs' crests along
 * the proximal phalanx), and its PIP and DIP stand at their measured shares of
 * that length from the web (Buryanov and Kotiuk 2010 Table III), where the
 * posture was read. The line turns at each joint over the elbow's rule, so the
 * bones keep their lengths and the straightened finger reaches its full
 * length.
 */
export namespace AutoMovieHumanFingerBones {
  /**
   * Build a finger's bones and skin law.
   *
   * @param d The finger's law in the hand form's axes.
   * @param index Finger, 1 for the index to 4 for the little finger.
   * @param mcp Its knuckle, left frame, mm.
   * @param frame The hand's frame on its knuckles.
   * @param webs Its webs' crests, left frame, mm.
   * @param external Its web-to-tip length, given its web's distance from its knuckle, mm.
   * @param map The hand's map from the form's axes to the left frame.
   * @param hand The hand's solved scales.
   */
  export function of(
    d: IAutoMovieHumanHandDigit,
    index: number,
    mcp: AutoMovieVector3Tuple,
    frame: IAutoMovieHumanHandFrame,
    webs: readonly AutoMovieVector3Tuple[],
    external: IAutoMovieHumanFingerBones.OfExternal,
    map: IAutoMovieHumanFingerBones.OfMap,
    hand: IAutoMovieHumanHandScales,
  ): IAutoMovieHumanHandFinger {
    return humanFingerBonesOf(d, index, mcp, frame, webs, external, map, hand);
  }
}
