import type { IAutoMovieMotionInterval, IAutoMovieVector3 } from "@automovie/interface";

/** What acts on a body from outside, beside the ground that bears it. */
export type IBodyLoad = IBodyLoad.IWeight | IBodyLoad.IForce;

/** Companion types of {@link IBodyLoad}. */
export namespace IBodyLoad {
  /**
   * The weight of another body on one that bears it. It acts at the mass centre of
   * the other body, so the bearer balances for both.
   */
  export interface IWeight extends IAutoMovieMotionInterval {
    /** The body that is borne. It is solved together with its bearer. */
    readonly performer: string;
    /**
     * Kilograms of it that rest on this bearer, with what the borne body carries.
     * Several bearers of one body each state their own part.
     */
    readonly mass: number;
  }

  /**
   * A level force on a point of the body, such as what a cart gives back to the
   * hands that push it. The body leans into it. The interval opens with the lean.
   */
  export interface IForce extends IAutoMovieMotionInterval {
    /** Film second from which the force acts, at or after the start. */
    readonly acts: number;
    /** The force on the body in world newtons, and the world point at which it acts. */
    at(second: number): Pick<IPush, "newtons" | "point">;
    /** How much of the whole lean the body has taken, from 0 to 1. */
    share(second: number): number;
  }

  /** A force at one instant. */
  export interface IPush {
    readonly newtons: IAutoMovieVector3;
    readonly point: IAutoMovieVector3;
    readonly share: number;
    /** Whether the force acts already, or the body only leans towards it. */
    readonly acting: boolean;
  }
}
