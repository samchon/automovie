import type { IAutoMovieResolvedFrame } from "../resolved/IAutoMovieResolvedFrame";
import type { IAutoMovieResolvedRig } from "../resolved/IAutoMovieResolvedRig";
import type { IAutoMovieStagedSampleBody } from "./IAutoMovieStagedSampleBody";

/**
 * Everything that a motion hands on at one second: what each body does and what
 * holds it.
 *
 * It names neither the motion nor the second. So two motions that agree there give
 * equal states, whatever they do before and behind. Numbers of bodies are those of the
 * order here, which is the order of the motion.
 */
export interface IAutoMovieStagedState {
  /** Every body, also one that does not exist at the second. */
  readonly bodies: readonly IAutoMovieStagedState.IBody[];

  /** The relations that hold, in the order of the motion. */
  readonly relations: readonly IAutoMovieStagedState.IRelation[];
}
export namespace IAutoMovieStagedState {
  /** One body. */
  export interface IBody {
    /** Id in the staging. */
    readonly id: string;

    /** Its rig. */
    readonly rig: IAutoMovieResolvedRig;

    /** Its places, values, rates and loose points, with their speeds. */
    readonly sample: IAutoMovieStagedSampleBody;

    /** What carries its root, or `null` when it moves by itself or does not exist. */
    readonly held: IHeld | null;
  }

  /** The place of a root in the link that carries it, as the motion stores it. */
  export interface IHeld {
    /** Number of the relation in `relations`. */
    readonly relation: number;

    /** Number of the holding body. */
    readonly body: number;

    /** Number of the holding link in the rig of that body. */
    readonly link: number;

    /** x, y, z of the root in the holding link, metres. */
    readonly place: Float64Array;

    /** The unit quaternion x, y, z, w of the root into the holding link. */
    readonly attitude: Float64Array;
  }

  /**
   * One relation that holds. A frame that a rule makes may name statements and moments
   * by numbers of the motion, which the state does not carry. So only a `fixed` frame
   * can be compared with one of another staging.
   */
  export interface IRelation {
    /** Its first frame. */
    readonly a: IAutoMovieResolvedFrame;

    /** Its second frame. */
    readonly b: IAutoMovieResolvedFrame;

    /** The share of the place of `b` that `a` gives, 0 to 1. */
    readonly lead: number;

    /** x, y, z of the point of touch in the world, metres, or `null` when the frames themselves meet. */
    readonly point: Float64Array | null;

    /** The force on `b` in the axes of `a`, newtons, or `null` when it was not computed. */
    readonly force: Float64Array | null;

    /**
     * The moment on `b` about the point of touch in the axes of `a`, newton metres, or
     * `null` when it was not computed.
     */
    readonly moment: Float64Array | null;
  }
}
