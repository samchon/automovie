import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieAngleRange } from "../../skeleton/IAutoMovieAngleRange";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelJointLimit } from "./IAutoMovieModelJointLimit";

/**
 * A joint that turns about three axes through one point, as a shoulder or a hip
 * does.
 *
 * It twists about its frame's `+Y`, flexes about `lateral` made square to that
 * and abducts about their cross product. Each range is an offset from rest in
 * degrees. An axis without one turns through the whole circle, and a joint
 * without any is free. It is a joint of the model's `entity` and no affordance.
 *
 * Follows `BallJoint` of build123d's `joints.py`, with its three angle ranges and
 * its reference plane.
 *
 * @template Id The model's joint and site ids.
 */
export interface IAutoMovieModelJointBall<Id extends string = string> {
  /** Joint id, unique among the model's joints and sites. */
  id: Id;

  /** Discriminator. */
  kind: "ball";

  /** The joint's frame at rest, `+Y` along the bone it turns. */
  at: IAutoMovieModelAnchor;

  /**
   * The direction it flexes about, in the model's axes at rest; any nonzero
   * length, but not along the bone.
   */
  lateral: Readonly<IAutoMovieVector3>;

  /** Flexion about `lateral`, right-handed, from rest or from a stated direction. */
  flexion?: Readonly<IAutoMovieAngleRange> | Readonly<IAutoMovieModelJointLimit>;

  /** Abduction about `lateral` cross the bone, right-handed. */
  abduction?: Readonly<IAutoMovieAngleRange>;

  /** Twist about the bone, right-handed. */
  twist?: Readonly<IAutoMovieAngleRange>;

  /**
   * The parts that move rigidly with it; a part has at most one joint. A part that a
   * repeat of which this joint is no part copies goes along with all its copies.
   */
  carries: readonly string[];

  /**
   * The joint that carries this one, or `null` for the model's root. Derived
   * when absent, and required for a joint on a part it carries itself.
   */
  rides?: Id | null;
}
