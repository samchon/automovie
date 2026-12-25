import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFingerGirths,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../skeleton/rig/AutoMovieHumanCanonicalBind";

/**
 * All that the calibration of a rig reads of a person, as plain data.
 *
 * It is the content by which a calibrated rig is found again. The calibration takes
 * nothing else, so a measure that moves no joint and no section makes no new rig, and
 * one that moves any of them always does. No measure is listed for either.
 */
export interface IHumanRigPlacement {
  /** Every measure of the body in millimetres, taken or most likely. */
  readonly measures: IAutoMovieHumanBodyMeasures;

  /** The section of the head at its largest girth. */
  readonly head: Pick<
    IAutoMovieHumanHeadIdentity,
    "length" | "cephalicIndex" | "circumference"
  >;

  /** The girths that were taken of single fingers. */
  readonly fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths>;

  /** The joints and the planes of the feet, placed from every measure that bears on them. */
  readonly anatomy: AutoMovieHumanCanonicalBind.IOutput;
}
