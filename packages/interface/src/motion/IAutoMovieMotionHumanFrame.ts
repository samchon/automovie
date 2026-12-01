import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/**
 * A performer's horizontal frame: an origin in world metres and a yaw in
 * degrees about +Y. Zero faces +Z; local x is the performer's left, y is up and
 * z is forward.
 */
export interface IAutoMovieMotionHumanFrame {
  /** Origin, world metres. */
  origin: IAutoMovieVector3;

  /** Heading about +Y, degrees. */
  yaw: number;
}

/** The props of `AutoMovieMotionHumanFrame`'s readers. */
export namespace IAutoMovieMotionHumanFrame {
  /** A frame target read at one second. */
  export interface IAt {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    seconds: number;

    /**
     * The acting performer's posture so far, at a second since the action's
     * start: the reader its own body targets are read on. Its carrier's
     * posture, or its entry posture held, when absent.
     */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;

    /**
     * Seconds earlier another performer's pose is read: a reaction delay. None
     * when absent; never applied to the acting performer or to a prop.
     */
    delay?: number;
  }

  /** A frame target expressed in another target's frame at one second. */
  export interface IRelative {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** The target whose frame it is expressed in. */
    in: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    seconds: number;

    /** The acting performer's posture so far, as {@link IAt.before}. */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;
  }

  /**
   * A ray cast onto a body's colliders at one second: where a hand laid on
   * the trunk, a cheek on a shoulder or a palm on a partner's back meets the
   * skin.
   */
  export interface IHit {
    /** The performer whose body is hit; the acting performer when absent. */
    entity?: string;

    /** The ray's start, world metres; outside the body. */
    from: IAutoMovieVector3;

    /** The ray's direction, world; any non-zero vector. */
    direction: IAutoMovieVector3;

    /** The ray's length, metres, positive; 1 when absent. */
    distance?: number;

    /**
     * The links whose colliders the ray may meet (`AutoMovieHumanoidBone`s);
     * every collider of the body when absent.
     */
    links?: readonly AutoMovieHumanoidBone[];

    /** Seconds since the action's start. */
    seconds: number;

    /** The acting performer's posture so far, as {@link IAt.before}. */
    before?: (seconds: number) => IAutoMovieMotionHumanPosture;

    /** A reaction delay for another performer, as {@link IAt.delay}. */
    delay?: number;
  }

  /** A legacy target parameter to convert to a frame target. */
  export interface IOf {
    /** The legacy target. */
    target: IAutoMovieMotionTarget;

    /**
     * `entry` yaws a floor frame (a world point) to the acting performer's
     * entry heading; the world's axes when absent.
     */
    facing?: "entry";
  }
  /** `formation`'s inputs. */
  export interface IFormation {
    /** The layout's shape. */
    shape: "line" | "column" | "circle" | "arc" | "grid";

    /** How many places. */
    count: number;

    /** The formation's centre on the floor, world metres. */
    center: IAutoMovieVector3;

    /** Metres between neighbouring places, positive. */
    spacing: number;

    /** The formation's front, degrees about +Y; 0 when absent. */
    heading?: number;

    /** A circle's or arc's radius, metres; from the spacing when absent. */
    radius?: number;

    /** The degrees an arc covers; 180 when absent. */
    span?: number;

    /** A grid's places per row; the square root of the count when absent. */
    columns?: number;

    /** Where each place faces; by shape when absent. */
    facing?: "heading" | "center" | "outward";
  }

  /** `distance`'s inputs. */
  export interface IDistanceProps {
    /** The first target. */
    from: IAutoMovieMotionFrameTarget;

    /** The second target. */
    to: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    seconds: number;
  }

  /** `level`'s inputs. */
  export interface ILevelProps {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    seconds: number;
  }

  /** `under`'s inputs. */
  export interface IUnderProps {
    /** The link's name. */
    link: string;

    /** The share along the link, 0 at its joint and 1 at its child's. */
    share: number;

    /** The entity the link belongs to; the acting performer when absent. */
    entity?: string;

    /** Seconds since the action's start. */
    seconds: number;
  }

  /**
   * Which surface `face` reads, and when.
   */
  export interface IFaceProps {
    /** The prop's subject. */
    prop: string;

    /** The surface's affordance id on the prop. */
    site: string;

    /** Seconds since the action's start. */
    seconds: number;
  }

  /**
   * A prop's surface (`face`): its frame and its finite outline.
   */
  export interface IFace {
    /** The surface's world frame, its +Y out of the material, metres. */
    frame: IAutoMovieRigidTransform;

    /**
     * The surface's boundary in its frame's XZ plane, metres, in order round
     * the surface.
     */
    outline: readonly IAutoMovieVector3[];
  }

  /**
   * A horizontal floor frame's readers (`floor`): `x` left, `y` up and `z`
   * forward, metres.
   */
  export interface IFloor {
    /** The origin, world metres. */
    readonly origin: IAutoMovieVector3;

    /** The heading, degrees about world +Y. */
    readonly yaw: number;

    /** The unit vector the frame faces along the floor, world. */
    readonly forward: IAutoMovieVector3;

    /** The frame's rotation, the heading's turn about world +Y. */
    readonly turn: IAutoMovieQuaternion;

    /**
     * A local point in the world.
     *
     * @param local The point, `x` left, `y` up, `z` forward, metres.
     * @param origin Another origin to lay it from under the same heading,
     *   world metres; the frame's own when absent.
     * @returns The world point, metres, a fresh vector.
     */
    point(
      local: IAutoMovieVector3,
      origin?: IAutoMovieVector3,
    ): IAutoMovieVector3;

    /**
     * A world point in the frame.
     *
     * @param world The world point, metres.
     * @returns `x` left, `y` up, `z` forward, metres, a fresh vector.
     */
    local(world: IAutoMovieVector3): IAutoMovieVector3;

    /**
     * A local direction in the world, the origin not applied.
     *
     * @param local The direction, `x` left, `y` up, `z` forward.
     * @returns The world direction, a fresh vector.
     */
    direction(local: IAutoMovieVector3): IAutoMovieVector3;
  }

}
