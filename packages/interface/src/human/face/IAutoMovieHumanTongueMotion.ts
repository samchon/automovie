import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHumanTonguePose } from "../rig/IAutoMovieHumanTonguePose";

/**
 * The motion of one link of the tongue at full weight of one direction of a tongue pose
 * field.
 *
 * A field value `v` of the motion's sign moves the link by `|v|` times the
 * motion. The motions of every field add on each axis, and the range of the axis
 * limits the sum.
 */
export interface IAutoMovieHumanTongueMotion {
  /** The tongue pose field the motion answers. */
  field: keyof IAutoMovieHumanTonguePose;

  /** The sign of the field value the motion answers: 1 or -1. */
  direction: 1 | -1;

  /** The joint of the rig of the skin that the motion moves. */
  joint: string;

  /** Degrees about the axis of that name. */
  flexion: number;

  /** Degrees about the axis of that name. */
  abduction: number;

  /** Degrees about the axis of that name. */
  twist: number;

  /** Slide in the frame of the parent, metres. Omitted or `null`, none. */
  translation?: IAutoMovieVector3 | null;
}
