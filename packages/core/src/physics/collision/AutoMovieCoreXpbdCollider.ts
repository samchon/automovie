import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedXpbdColliderGeometry } from "../../internal/xpbd-collider/IPreparedXpbdColliderGeometry";
import { prepareXpbdColliderGeometry } from "../../internal/xpbd-collider/prepareXpbdColliderGeometry";
import { readXpbdColliderBodyPose } from "../../internal/xpbd-collider/readXpbdColliderBodyPose";
import { readXpbdColliderBounds } from "../../internal/xpbd-collider/readXpbdColliderBounds";
import { readXpbdColliderRotation } from "../../internal/xpbd-collider/readXpbdColliderRotation";
import { readXpbdColliderTranslation } from "../../internal/xpbd-collider/readXpbdColliderTranslation";
import type { AutoMovieCoreXpbdBody } from "../solver/AutoMovieCoreXpbdBody";

/**
 * A convex collider riding an XPBD world body, with its contact material.
 *
 * A sensor only reports overlaps, so compliant layers can apply their own
 * law. Friction and restitution combine with the other collider's by their
 * mean, the rule the simulation's profiles were authored against.
 */
export class AutoMovieCoreXpbdCollider {
  /** Its handle, unique in its world. */
  public readonly handle: number;

  /** The body it rides. */
  public readonly body: AutoMovieCoreXpbdBody;

  /** The shape, its transform in the body frame. */
  public readonly shape: IAutoMoviePhysicalShape;

  /** Coulomb friction coefficient. */
  public readonly friction: number;

  /** Normal restitution coefficient. */
  public readonly restitution: number;

  /** Whether it only reports overlaps. */
  public readonly sensor: boolean;

  private readonly geometry: IPreparedXpbdColliderGeometry;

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
    body: AutoMovieCoreXpbdBody,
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
   * Prepare its support function at its body's present pose.
   *
   * @returns The world point farthest along a world direction, metres.
   */
  public support(): (direction: IAutoMovieVector3) => IAutoMovieVector3 {
    return this.geometry.support(this.bodyPose());
  }

  /**
   * Read the body it rides.
   *
   * @returns The world's own body record, not a copy.
   */
  public parent(): AutoMovieCoreXpbdBody {
    return this.body;
  }

  /**
   * Read the body frame's world pose, the shape transform's parent.
   *
   * @returns A fresh pose, world metres.
   */
  public bodyPose(): IAutoMovieRigidTransform {
    return readXpbdColliderBodyPose(this.body);
  }

  /**
   * Read the world axis-aligned bounds of the shape's local box.
   *
   * The local box turns into the world by `half_world = |R| half_local`; it
   * encloses the shape, so a pair whose bounds are apart cannot touch.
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
   * Read the shape frame's world position.
   *
   * @returns A fresh vector, world metres.
   */
  public translation(): IAutoMovieVector3 {
    return readXpbdColliderTranslation(this.body, this.shape);
  }

  /**
   * Read the shape frame's world rotation.
   *
   * @returns A fresh unit quaternion.
   */
  public rotation(): IAutoMovieQuaternion {
    return readXpbdColliderRotation(this.body, this.shape);
  }
}

/** Companion types of {@link AutoMovieCoreXpbdCollider}. */
export namespace AutoMovieCoreXpbdCollider {
  /** A box in a shape's frame. */
  export interface IBox {
    /** Centre in the shape frame, metres. */
    centre: IAutoMovieVector3;

    /** Half-extents along the shape frame's axes, metres. */
    half: IAutoMovieVector3;
  }
}
