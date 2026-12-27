import type { IAutoMovieRigSolid } from "@automovie/interface";

/** What stands in the way at one opening while a scene is played. */
export interface IPlayedOpening {
  /** Path of the opening. */
  readonly path: readonly string[];

  /** Id of the body that stands for the model of the opening, or `null` while that rests. */
  readonly body: string | null;

  /** What rests there and has a solid. */
  readonly rests: readonly IPlayedOpening.IRest[];
}
export namespace IPlayedOpening {
  /** One thing that rests in the opening. */
  export interface IRest {
    /**
     * Path of the thing, its names joined by slashes. The wall and a model that no body stands
     * for have that of the opening.
     */
    readonly id: string;

    /** Its solids in the world. */
    readonly solids: readonly IAutoMovieRigSolid[];
  }
}
