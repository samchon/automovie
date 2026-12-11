import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieMotionHumanRacketPosition } from "./AutoMovieMotionHumanRacketPosition";
import type { AutoMovieMotionHumanRacketStroke } from "./AutoMovieMotionHumanRacketStroke";
import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * Racket-sport strokes and the solo ready position, split step and golf
 * address. A named implement stays in the racket hand through preparation,
 * impact and recovery.
 *
 * - Ready position: both feet step into the authored stance and the racket is
 *   presented at the authored height, supported by the other hand.
 * - Split step: from the ready position's width, a small hop of 3 % of the
 *   stature (provisional) in 0.3 s, landing a quarter shoulder width wider on
 *   each side, the step that precedes every stroke (Elliott et al. 1986 place
 *   it before the serve's backswing; here before any stroke).
 * - Golf address: both feet step into the authored stance and the trunk leans
 *   over the club as its two hands meet the authored address. The scene can
 *   supply an excursion between the addressed pose and a waggle pose.
 *
 * The ready and address positions take the contact frames and their timings
 * from `address`. The positions of the hands and feet depend on the performer,
 * sport and implement rather than a universal grip or floor mark.
 */
export namespace IAutoMovieMotionHumanRacket {
  /** Parameters. */
  export interface IParams {
    /** The position or stroke. */
    kind: IAutoMovieMotionHumanRacket.Kind;

    /** The racket or lead hand; the performer's dominant hand when absent. */
    hand?: "left" | "right";

    /** Seconds held at the final address, at least 0; none when absent. */
    hold?: number;

    /**
     * The held racket subject during a ready position, split step or stroke.
     * Omit to rehearse without a prop.
     */
    implement?: string;

    /** The setup for `readyPosition` or `golfAddress`. */
    address?: IAddress;

    /**
     * The desired centre of the striking face at the stroke, in world metres.
     * Omit for a body-relative rehearsal.
     */
    contactAt?: IAutoMovieVector3;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** The measured or authored keys of a ready position, address or batting stance. */
  export type IAddress = IStance & (IRehearsedAddress | IHeldAddress);

  /** The foot placement and balance common to both kinds of address. */
  export interface IStance {
    /** The two sole frames at the final stance. */
    feet: IAutoMovieMotionHumanBase.IFootTargets;

    /** The seconds of the first and second foot placements. */
    step: readonly [number, number];

    /** Seconds to unwind the lean and let the stance feed the next movement. */
    recovery: number;

    /** Forward trunk lean in degrees. Omit for an upright position. */
    lean?: number;
  }

  /** The actor sets both hands at the rehearsed grip frames. */
  export interface IRehearsedAddress {
    /** The rehearsal's hand sites. */
    hands: IHandTargets;

    /** A rehearsal has no implement. */
    tool?: never;
  }

  /** The actor places a held implement and the support hand grips its site. */
  export interface IHeldAddress {
    /** A held implement determines both hand sites. */
    hands?: never;

    /** The implement's pose and supporting hand when held. */
    tool: IToolAddress;
  }

  /** Two hand grip frames for a rehearsal. */
  export interface IHandTargets {
    /** The left grip frame. */
    left: IAutoMovieMotionFrameTarget;

    /** The right grip frame. */
    right: IAutoMovieMotionFrameTarget;
  }

  /** A two-handed setup for a held implement. */
  export interface IToolAddress {
    /** The stable frame in which the prop's poses are given. */
    frame: IAutoMovieMotionFrameTarget;

    /** The prop's complete pose at the settled address. */
    pose: IAutoMovieRigidTransform;

    /** The site the supporting hand takes. */
    support: string;

    /** The motion the supporting grip allows on the site. */
    freedom: IAutoMovieMotionContactFreedom;

    /** Two outward-and-return excursions from the address, when requested. */
    waggle?: IWaggle;
  }

  /** The action's two authored golf address excursions. */
  export interface IWaggle {
    /** The implement pose at each outward extreme. */
    pose: IAutoMovieRigidTransform;

    /** Seconds from address to the extreme, or back from it. */
    seconds: number;
  }

  /** Solo racket and golf positions and court strokes. */
  export type Kind =
    | AutoMovieMotionHumanRacketPosition
    | AutoMovieMotionHumanRacketStroke;
}
