import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A strap drawn taut over parts: a girth, a stirrup's leather, a bag's strap
 * over a shoulder, a belt, a bandage.
 *
 * It states one of two ways. In a plane it goes round one part from one anchor
 * to another, and over parts it passes any anchors in turn. Its section is round
 * or flat. The anchors give its place, so no connection places it.
 *
 * It is straight between the places where it touches, so it is spanned across
 * hollows. A place that lies inside a part, or nearer to its surface than the
 * strap's middle can, is passed at the nearest point where there is room.
 *
 * It publishes `segments` straight bars from feature zero in the order of its
 * run. A round one has `+Y` along the run, a flat one `+X` along the run and
 * `+Y` out of the part.
 *
 * What it cannot meet, such as a place between two parts that is narrower than
 * itself, is told with the distance, and it is drawn as near to it as it comes.
 */
export type IAutoMovieModelShapeStrap = IAutoMovieModelShapeStrap.IBase &
  (IAutoMovieModelShapeStrap.IInPlane | IAutoMovieModelShapeStrap.IOver) &
  (IAutoMovieModelShapeStrap.IRound | IAutoMovieModelShapeStrap.IFlat);

/** The ways a strap takes, its sections, and what all straps state. */
export namespace IAutoMovieModelShapeStrap {
  /** What every strap states. */
  export interface IBase {
    /** Discriminator. */
    type: "strap";

    /**
     * Space left between the strap and the parts, metres; none when absent.
     *
     * @minimum 0
     */
    gap?: number;

    /**
     * Straight bars along the run. Each publishes one numbered feature. A strap
     * over parts has one between two of its places at least.
     *
     * @type uint32
     * @minimum 1
     */
    segments: number;
  }

  /**
   * Round one part in a plane.
   *
   * It runs straight from an end to where it first touches, round the cut of the
   * part, and straight on. With both ends at one place it goes round once.
   *
   * OpenSim 7e60ab548bd7, `WrapEllipsoid.cpp` lines 535–550, illustrates
   * finding tangent points in a wrapping plane. MuJoCo da8449a12f4c,
   * `src/engine/engine_util_misc.c` lines 114–169, selects the winding of a
   * circular arc through a side point. Here the cut supplies the convex
   * boundary and `toward` selects which way the strap runs around it.
   */
  export interface IInPlane {
    /** The part it goes round. */
    round: string;

    /** A frame in the plane it lies in, which is square to the frame's `+Y`. */
    plane: IAutoMovieModelAnchor;

    /**
     * The side of the part it passes on, along the model's axes. One square to
     * the plane is told, and the strap takes the shorter way.
     */
    toward: IAutoMovieVector3;

    /** Where it starts; its orientation is ignored. */
    from: IAutoMovieModelAnchor;

    /** Where it ends; its orientation is ignored. */
    to: IAutoMovieModelAnchor;

    /**
     * Ends the strap where it last touches the part instead of at `to`, for a
     * free run that a line or another part continues.
     */
    loose?: boolean;
  }

  /** Over any parts, past places in turn. */
  export interface IOver {
    /** What it lies on and past which places it runs. */
    over: {
      /** The parts it lies on. It passes through every other part. */
      parts: string[];

      /**
       * The places it passes, in turn; their orientation is ignored.
       *
       * Two at least. From one to the next it runs on the side that both face
       * and takes the shorter way there, so a turn round a limb needs a place on
       * each side, and a crossing or a spiral follows from the places alone.
       *
       * @minItems 2
       */
      anchors: IAutoMovieModelAnchor[];

      /**
       * Whether it runs on from the last place to the first; it ends there when
       * absent. A closed one needs three places to say by which way it returns.
       */
      closed?: boolean;

      /**
       * Whether only its two ends are held and the places between them say no
       * more than the way, along which it slides until it is as short as it can
       * be. When absent it is held at each place. One that is both closed and
       * taut is held nowhere and can slip off, which is told, and it is then
       * held at each place.
       */
      taut?: boolean;
    };
  }

  /** A round section. */
  export interface IRound {
    /**
     * The strap's own radius, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }

  /** A flat section, which lies on the parts with its width. */
  export interface IFlat {
    /**
     * Size across the run along the surface, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Size out of the parts, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;
  }
}
