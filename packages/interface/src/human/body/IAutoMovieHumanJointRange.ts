import type { AutoMovieHumanJointName } from "../construction/AutoMovieHumanJointName";

/**
 * How far one joint of a person goes, where it goes otherwise than that of most people.
 *
 * The angles are those that the clinic reads, in degrees, and 0 is the upright body with hanging
 * arms. Flexion, abduction and external rotation are positive, and extension, adduction and
 * internal rotation negative. An omitted axis keeps the usual range. Motion and the drawn skin
 * read the same ranges.
 *
 * Where a bend opens another axis, as at the hip, the stated range is the widest one over all
 * bends. An arm counts against the trunk, so its range holds what the collarbone gives to it.
 *
 * The eyes and the jaw have measures of their own, `eyeTurn` and `mouthOpening`, and no row here.
 */
export interface IAutoMovieHumanJointRange {
  /** The joint, on its own side. Each joint has at most one row. */
  joint: AutoMovieHumanJointName;

  /** Flexion and extension. */
  flexion?: IAutoMovieHumanJointRange.IAngle;

  /** Abduction and adduction. For the collarbone, its rise and fall. */
  abduction?: IAutoMovieHumanJointRange.IAngle;

  /** Turn about the length of the limb. */
  twist?: IAutoMovieHumanJointRange.IAngle;
}
export namespace IAutoMovieHumanJointRange {
  /** The angles that a joint reaches about one axis, both ends included. */
  export interface IAngle {
    /**
     * Least angle, degrees.
     *
     * @minimum -180
     * @maximum 0
     */
    min: number;

    /**
     * Greatest angle, degrees.
     *
     * @minimum 0
     * @maximum 180
     */
    max: number;
  }
}
