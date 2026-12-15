import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieBody } from "../model/IAutoMovieBody";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";

/**
 * One link's rigid body: its mass and centre, principal inertia, colliders and
 * the model parts that move with it, all in the link's frame.
 *
 * A door leaf's collider and drawn parts therefore swing with its hinge, and a
 * horse's barrel moves with its trunk. Centre of mass, support polygons and
 * sweep audits read these and nothing else. A link without a body is massless,
 * has no collider and draws nothing of its own.
 */
export interface IAutoMovieLinkBody<Link extends string = string> {
  /** The link this body belongs to. */
  link: Link;

  /** Mass, centre and contact material, in the link's frame. */
  body: IAutoMovieBody;

  /**
   * Principal moments of inertia, kilogram square metres, about axes turned by
   * `principal` from the link's frame. When absent, the inertia of the
   * colliders as uniform solids of the body's mass is used.
   */
  inertia?: IAutoMovieVector3;

  /**
   * The rotation of the principal axes from the link's frame; identity when
   * absent.
   */
  principal?: IAutoMovieQuaternion;

  /** Colliders in the link's frame; none when empty. */
  shapes: IAutoMoviePhysicalShape[];

  /**
   * Ids of the owning model's parts drawn rigidly with this link, each part on
   * at most one link. A part on no link is drawn with the root.
   */
  parts: string[];
}
