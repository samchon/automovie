import type { IAutoMovieStagingCondition } from "@automovie/interface";

import type { IPlaygroundStaging } from "../../playground/structures/IPlaygroundStaging";

/**
 * One staging among those that a scene shows.
 *
 * The parts of a scene share its ground and its clock and nothing else: each is compiled alone,
 * and nobody in one touches or waits for anybody in another. Whatever does so belongs into one
 * part. So a line-up is a row of parts, and a story is a scene of one.
 */
export interface IScenePart {
  /** Unique among the parts of the scene. */
  readonly id: string;

  /** Where the origin of the staging lies in the scene. Its middle when absent. */
  readonly at?: IScenePart.IPlace;

  /**
   * Whoever or whatever plays it. Parts of one player follow each other, and only one of them is
   * seen at a time. Its own id when absent, so that it is seen all the time.
   */
  readonly player?: string;

  /** Second of the scene at which it begins. When the part before of the same player ends when absent, else 0. */
  readonly from?: number;

  /** What it plays. */
  readonly plays: IScenePart.Played;
}
export namespace IScenePart {
  /** A place on the ground of the scene, metres, and a heading, degrees. */
  export interface IPlace {
    readonly x?: number;
    readonly z?: number;
    readonly yaw?: number;
  }

  /** What a part can play. */
  export type Played = ICase | IComposition;

  /** One of the staged cases of `@automovie/motions`. */
  export interface ICase {
    readonly type: "case";

    /** Its name in the list of the cases. */
    readonly name: string;

    /** Name in the measured population of whoever plays the persons that the case does not name. */
    readonly person: string;
  }

  /** A staging of the gallery's own. */
  export interface IComposition {
    readonly type: "composition";
    readonly composition: IPlaygroundStaging;

    /** What the scene demands of the finished motion. */
    readonly expects: readonly IAutoMovieStagingCondition[];
  }
}
