import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * One quantity read of a trail's object at each of the trail's seconds. The
 * owner of the quantity names it, so a reader needs to know only how its values
 * are written.
 */
export type IAutoMovieInspectionTrailChannel =
  | IAutoMovieInspectionTrailChannel.IScalar
  | IAutoMovieInspectionTrailChannel.IVector
  | IAutoMovieInspectionTrailChannel.IFrame
  | IAutoMovieInspectionTrailChannel.IText;

/** The four ways a channel's values are written. */
export namespace IAutoMovieInspectionTrailChannel {
  /** What every channel states. */
  export interface IBase<Value> {
    /** The channel's id, unique in its trail. */
    readonly id: string;

    /** The quantity's name for a person. */
    readonly label: string;

    /**
     * Unit of the numbers, such as `m`, `deg`, `rad/s` or `cycle`: `1` for a
     * pure number and empty for text. A frame's unit is that of its position.
     */
    readonly unit: string;

    /** Smallest step of a number that has a meaning, in the channel's unit. */
    readonly resolution?: number;

    /** One value per second of the trail, null where the owner has none. */
    readonly values: readonly (Value | null)[];

    /**
     * Film seconds at which the owner's reading held a number that is not
     * finite. The value there is null.
     */
    readonly invalid?: readonly number[];
  }

  /** One number, such as an angle or a speed. */
  export interface IScalar extends IBase<number> {
    /** Discriminates a number. */
    readonly type: "scalar";
  }

  /** Three components, such as a velocity or a direction. */
  export interface IVector extends IBase<IAutoMovieVector3> {
    /** Discriminates three components. */
    readonly type: "vector";

    /**
     * Whether the components follow the world's axes or those of an object, the
     * trail's own unless the label names another.
     */
    readonly space: "world" | "local";
  }

  /** A position with a rotation in world axes, such as a place on a path. */
  export interface IFrame extends IBase<IPlace> {
    /** Discriminates a position with a rotation. */
    readonly type: "frame";
  }

  /** Words, such as the name of a state. */
  export interface IText extends IBase<string> {
    /** Discriminates words. */
    readonly type: "text";
  }

  /** A position with a rotation. */
  export interface IPlace {
    /** The position, in the channel's unit. */
    readonly position: IAutoMovieVector3;

    /** The rotation as a unit quaternion. */
    readonly rotation: IAutoMovieQuaternion;
  }
}
