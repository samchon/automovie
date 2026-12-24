import type {
  IAutoMovieMesh,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** A flame's shape and light output as functions of the shot time. */
export interface IFlameSurface {
  /**
   * Turns +Y of the mesh to the direction in which hot gas rises in the world.
   * Null when the emitter itself glows.
   */
  readonly rise: IAutoMovieQuaternion | null;

  /** Expected value of `area`, about which `read` varies. */
  readonly mean: number;

  /** Read at one shot-local second, in any order. */
  read(second: number): IFlameSurface.ISample;
}

export namespace IFlameSurface {
  export interface ISample {
    /** Metres, with the emitter at the origin and +Y up the flame. */
    readonly mesh: IAutoMovieMesh;

    /**
     * Area in square metres that gives the light of the flame at its full
     * luminance. A surface gives it all over. Gas gives light by the way through
     * it, which over a round section is π / 4 of the way through its middle.
     */
    readonly area: number;
  }
}
