import type { IAutoMovieMesh } from "@automovie/interface";

/** A flame's shape and light output as functions of the shot time. */
export interface IFlameSurface {
  /** Whether hot gas rises from the emitter, or the emitter itself glows. */
  readonly rises: boolean;

  /** Expected silhouette area in square metres, about which `read` varies. */
  readonly mean: number;

  /** Read at one shot-local second, in any order. */
  read(second: number): IFlameSurface.ISample;
}

export namespace IFlameSurface {
  export interface ISample {
    /** Metres, with the emitter at the origin and +Y up the flame. */
    readonly mesh: IAutoMovieMesh;

    /** Silhouette area in square metres. */
    readonly area: number;

    /** Factor on the surface's luminance, with an expected value of 1. */
    readonly glow: number;
  }
}
