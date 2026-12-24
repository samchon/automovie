import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanLimbRest } from "../limb/IAutoMovieHumanLimbRest";

/**
 * The joint places from which the bind skeleton is laid out. Points are
 * calibration millimetres: `+X` forward, `+Y` up and `+Z` left, from the
 * ankles' midpoint on the floor.
 */
export namespace IAutoMovieHumanSkeletonLaw {
  /** The person whose bones are placed. */
  export interface IInputs {
    /** How far the two curves of the spine turn, degrees. */
    spine: {
      /** Backward turn of the lower back, `lordoticAngle` of the person. */
      lordotic: number;

      /** Forward turn of the upper back, `kyphoticAngle` of the person. */
      kyphotic: number;
    };

    /** The arm, hand, leg and foot joints of each side. */
    limbs: IAutoMovieHumanLimbRest.IOutput;

    /** The left clavicle's joint with the breastbone. */
    sternoclavicular: AutoMovieVector3Tuple;

    /** The neck's and the head's joints. */
    head: IHead;
  }

  /** The joints and ends of the neck and head. */
  export interface IHead {
    /** The joint between the last neck vertebra and the trunk. */
    neck: AutoMovieVector3Tuple;

    /** The joint between the first two neck vertebrae. */
    atlas: AutoMovieVector3Tuple;

    /** The joint between the skull and the first neck vertebra. */
    skull: AutoMovieVector3Tuple;

    /** The vertex, over the skull's joint. */
    crown: AutoMovieVector3Tuple;

    /** The middle of the jaw's two hinges. */
    jaw: AutoMovieVector3Tuple;

    /** Menton, the jaw's end. */
    chin: AutoMovieVector3Tuple;

    /** The middle of the two tragia. */
    tragion: AutoMovieVector3Tuple;

    /** The eyeballs. */
    eyes: Record<"left" | "right", IEye>;
  }

  /** One eyeball. */
  export interface IEye {
    /** The globe's centre. */
    centre: AutoMovieVector3Tuple;

    /** The globe's foremost point in a straight gaze. */
    front: AutoMovieVector3Tuple;
  }
}
