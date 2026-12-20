import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Builds contact frames and composes rigid transforms in archetype space.
 *
 * Frames are `IAutoMovieTransform` records in metres with unit scale, in the
 * model's own space: `+Y` up, `+Z` the front of a thing that has one, and `+X`
 * to the left of someone facing along `+Z`, the right-handed convention of glTF
 * that the engine's figures stand in. Core's `AutoMovieGeometryTransform` and
 * `AutoMovieGeometryRigidTransform` compute each of them.
 */
export namespace AutoMovieArchetypeFrame {
  /**
   * A rigid motion of the model's space: a point `p` goes to `rotation * p +
   * translation`.
   */
  export interface IMotion {
    /** The turn, a unit quaternion. */
    rotation: IAutoMovieQuaternion;

    /** The shift after the turn, metres. */
    translation: IAutoMovieVector3;
  }

  /** Unit scale for contact frames. Constructors copy these three components. */
  export const UNIT: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

  /**
   * Copies a frame's position, orientation and scale into independent records.
   *
   * @param frame Current scale, translation and orientation in the caller's
   *   frame.
   * @returns An independently owned identical frame.
   */
  export function copy(frame: IAutoMovieTransform): IAutoMovieTransform {
    return AutoMovieGeometryTransform.of(
      { ...frame.translation },
      { ...frame.rotation },
      { ...frame.scale },
    );
  }

  /**
   * Creates a unit-scale contact frame from its normal and along direction.
   *
   * @param at The frame's origin, metres.
   * @param out The direction of `+Y`, out of the contact; any length.
   * @param along The direction of `+X`, the contact's line; any length, made
   *   perpendicular to `out`. Absent, `AutoMovieGeometryTransform.facing` chooses a
   *   perpendicular, the same for equal `out`.
   * @returns The frame, with unit scale.
   * @throws Error for zero or represented-parallel directions.
   */
  export function facing(
    at: IAutoMovieVector3,
    out: IAutoMovieVector3,
    along?: IAutoMovieVector3,
  ): IAutoMovieTransform {
    return AutoMovieGeometryTransform.facing(at, out, along);
  }

  /**
   * Places an unrotated contact frame at the supplied point in metres.
   *
   * @param at The frame's origin, metres.
   * @returns The frame, unrotated, with unit scale.
   */
  export function upright(at: IAutoMovieVector3): IAutoMovieTransform {
    return AutoMovieGeometryTransform.of(
      { ...at },
      AutoMovieGeometryTransform.identity().rotation,
    );
  }

  /**
   * Reads a rotated coordinate axis in the frame's parent space.
   *
   * @param frame The frame.
   * @param axis Which of its axes.
   * @returns The unit direction.
   */
  export function axis(
    frame: IAutoMovieTransform,
    axis: "x" | "y" | "z",
  ): IAutoMovieVector3 {
    return AutoMovieGeometryTransform.axis(frame, axis);
  }

  /**
   * Maps a rigid frame's local point to its parent space.
   *
   * @param frame The frame.
   * @param local The point in the frame's coordinates, metres.
   * @returns The point in the frame's parent space.
   */
  export function point(
    frame: IAutoMovieTransform,
    local: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieGeometryRigidTransform.preparePoint({
      position: frame.translation,
      rotation: frame.rotation,
    })(local);
  }

  /**
   * Applies a rigid motion and copies the frame's existing scale.
   *
   * @param motion The motion of the space the frame is in.
   * @param frame The frame.
   * @returns The moved frame; its scale is kept.
   */
  export function move(
    motion: IMotion,
    frame: IAutoMovieTransform,
  ): IAutoMovieTransform {
    return AutoMovieGeometryTransform.compose(
      AutoMovieGeometryTransform.of(motion.translation, motion.rotation),
      frame,
    );
  }

  /**
   * Expresses a child contact frame in its parent's space.
   *
   * Applies the parent's rotation and translation. The result keeps the child's
   * scale.
   *
   * @param parent The parent frame, such as a model's placement in the world.
   * @param child The frame in the parent's coordinates.
   * @returns The child frame in the parent's space.
   */
  export function compose(
    parent: IAutoMovieTransform,
    child: IAutoMovieTransform,
  ): IAutoMovieTransform {
    return AutoMovieGeometryTransform.compose(parent, child);
  }
}
