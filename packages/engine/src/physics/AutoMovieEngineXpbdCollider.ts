import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareXpbdColliderGeometry } from "../internal/xpbd-collider/prepareXpbdColliderGeometry";
import { readXpbdColliderBodyPose } from "../internal/xpbd-collider/readXpbdColliderBodyPose";
import { readXpbdColliderBounds } from "../internal/xpbd-collider/readXpbdColliderBounds";
import { readXpbdColliderRotation } from "../internal/xpbd-collider/readXpbdColliderRotation";
import { readXpbdColliderTranslation } from "../internal/xpbd-collider/readXpbdColliderTranslation";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";

/**
 * One convex collider of the engine's extended position-based dynamics world
 * (`AutoMovieEngineXpbdWorld`), riding a body: its shape in the body frame and its
 * contact material.
 *
 * A sensor collider takes part in no contact response and is reported only as
 * an overlap, the way the compliant layers of the physical simulation apply
 * their own law. Friction and restitution combine with the other collider's by
 * their mean, the combine rule the physical simulation's profiles were authored
 * against.
 */
export class AutoMovieEngineXpbdCollider {
  /** Its handle, unique in its world. */
  public readonly handle: number;

  /** The body it rides. */
  public readonly body: AutoMovieEngineXpbdBody;

  /** The shape, its transform in the body frame. */
  public readonly shape: IAutoMoviePhysicalShape;

  /** Coulomb friction coefficient. */
  public readonly friction: number;

  /** Normal restitution coefficient. */
  public readonly restitution: number;

  /** Whether it only reports overlaps. */
  public readonly sensor: boolean;

  private readonly geometry: ReturnType<typeof prepareXpbdColliderGeometry>;

  /**
   * Create a collider on a body.
   *
   * @param handle Its handle, unique in its world.
   * @param body The body it rides.
   * @param shape The shape, its transform in the body frame.
   * @param friction Coulomb friction coefficient.
   * @param restitution Normal restitution coefficient.
   * @param sensor Whether it only reports overlaps.
   */
  public constructor(
    handle: number,
    body: AutoMovieEngineXpbdBody,
    shape: IAutoMoviePhysicalShape,
    friction: number,
    restitution: number,
    sensor: boolean,
  ) {
    this.handle = handle;
    this.body = body;
    this.shape = shape;
    this.friction = friction;
    this.restitution = restitution;
    this.sensor = sensor;
    this.geometry = prepareXpbdColliderGeometry(shape);
  }

  /**
   * Its support point at its body's present pose.
   *
   * @returns The world point farthest along a world direction, metres.
   */
  public support(): (direction: IAutoMovieVector3) => IAutoMovieVector3 {
    return this.geometry.support(this.bodyPose());
  }

  /**
   * The body it rides.
   *
   * @returns The world's own body record, not a copy.
   */
  public parent(): AutoMovieEngineXpbdBody {
    return this.body;
  }

  /**
   * The body frame's world pose, which the shape's own transform is relative
   * to.
   *
   * @returns A fresh pose, world metres.
   */
  public bodyPose(): IAutoMovieRigidTransform {
    return readXpbdColliderBodyPose(this.body);
  }

  /**
   * World axis-aligned bounds of the shape's own box: the box of the shape in
   * its frame (a hull's vertex extremes, a box's half-extents, a capsule's and
   * a sphere's radius-widened axis), turned into the world with `half_world =
   * |R| half_local`. It encloses the shape, so a pair whose bounds are apart
   * cannot touch.
   *
   * @returns World minimum and maximum, metres.
   */
  public bounds(): IAutoMoviePhysicalShapeBounds.IResult {
    return readXpbdColliderBounds(
      this.rotation(),
      this.translation(),
      this.geometry.box,
    );
  }

  /**
   * The shape frame's world position: the body frame's origin plus the shape's
   * offset rotated by the body.
   *
   * @returns A fresh vector, world metres.
   */
  public translation(): IAutoMovieVector3 {
    return readXpbdColliderTranslation(this.body, this.shape);
  }

  /**
   * The shape frame's world rotation: the body's rotation times the shape's
   * body-frame rotation.
   *
   * @returns A fresh unit quaternion.
   */
  public rotation(): IAutoMovieQuaternion {
    return readXpbdColliderRotation(this.body, this.shape);
  }
}

/** Companion types of {@link AutoMovieEngineXpbdCollider}. */
export namespace AutoMovieEngineXpbdCollider {
  /** A box in a shape's frame. */
  export interface IBox {
    /** Centre in the shape frame, metres. */
    centre: IAutoMovieVector3;

    /** Half-extents along the shape frame's axes, metres. */
    half: IAutoMovieVector3;
  }
}
