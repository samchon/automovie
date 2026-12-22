import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The ways in which a hold may give without letting go: a palm that spins on a
 * wall, a fist that rolls round a bar.
 *
 * The solve chooses one value for each motion. Every instant and every limb with
 * the same id shares it, so a hand that has taken hold does not slip.
 */
export interface IBodyFreedom {
  readonly id: string;
  /** How much of the choice this instant shows, rising from 0 to 1 on the way to the hold. */
  readonly share: number;
  /** The motions in order, each in the frame of the held bone where the reference holds it. */
  readonly motions: readonly IBodyFreedom.IMotion[];
}

/** Companion types of {@link IBodyFreedom}. */
export namespace IBodyFreedom {
  /** A turn in degrees or a slide in metres from the reference, zero included. */
  export interface IMotion {
    readonly type: "turn" | "slide";
    /** The unit direction that it turns about or slides along. */
    readonly axis: IAutoMovieVector3;
    /** A point on the axis of a turn. */
    readonly point: IAutoMovieVector3;
    readonly least: number;
    readonly most: number;
  }
}
