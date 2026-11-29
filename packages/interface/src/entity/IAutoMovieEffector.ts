import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { AutoMovieEffectorKind } from "./AutoMovieEffectorKind";

/**
 * A link that touches the world, with the frame it touches by: a palm, a sole,
 * a hoof, a tyre's patch, a muzzle.
 *
 * Foot placement, ground fit, support polygons, grips and slot claims address
 * effectors by id, never by a named bone, so one kernel plants a person's foot,
 * a horse's hoof and a road wheel. `contact` is the contact frame in the link's
 * frame with `+Y` out of the contact surface; `chain` lists the links an
 * inverse-kinematic solve may move to place it.
 */
export interface IAutoMovieEffector<Link extends string = string> {
  /** The effector's id, unique within the entity. */
  id: string;

  /** What it touches with. */
  kind: AutoMovieEffectorKind;

  /** The link that carries it. */
  link: Link;

  /** The contact frame in the link's frame, `+Y` out of the contact. */
  contact: IAutoMovieRigidTransform;

  /**
   * The links an IK solve may move to place it, root-most first and ending at
   * `link`; empty for an effector no solve places, such as a road wheel.
   */
  chain: Link[];

  /** Its side, for mirrored laws; absent on the midline. */
  side?: "left" | "right";
}
