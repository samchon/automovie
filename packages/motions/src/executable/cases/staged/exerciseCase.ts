import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionExercise } from "../../../templates/activity/exercise/AutoMovieMotionExercise";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { graspOf } from "./graspOf";

/**
 * The person `a` does one exercise of `AutoMovieMotionExercise` on the ground of the scene: the act
 * `set`, whose moments are the names of the positions.
 *
 * @param exercise The exercise, whose name alone is enough.
 */
export function exerciseCase(name: string, { side = "right", loads, ...exercise }: exerciseCase.IExercise, { beside, also = [] }: exerciseCase.IMore = {}): IStagedCase {
  return companyCase(name, {
    persons: [{ id: "a", moves: true }], ...(beside === undefined ? {} : { things: beside }),
    does: () => [AutoMovieMotionExercise.exercise({
      ...exercise, side, still: 0.3,
      ...(loads === undefined ? {} : { loads: { hands: loads, arrives: 0.1, closes: 0.2, ...graspOf.TOUCH } }),
      id: "set", location: here(), from: STAGE_START, body: "a", ground: GROUND_TOP,
    } as AutoMovieMotionExercise.IOnGround | AutoMovieMotionExercise.IOnThing), ...also],
  });
}
export namespace exerciseCase {
  /** An exercise without who does it, where and when. */
  export type IExercise = IStated<AutoMovieMotionExercise.IOnGround> | IStated<AutoMovieMotionExercise.IOnThing>;

  /** What a case adds. */
  export interface IMore {
    /** Further bodies. */
    readonly beside?: () => readonly IPlacedModel[];

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  type IStated<Props> = Props extends unknown
    ? Omit<Props, "id" | "location" | "from" | "body" | "ground" | "side" | "still" | "loads"> & {
        readonly side?: AutoMovieBodySide;
        readonly loads?: Readonly<Partial<Record<AutoMovieBodySide, string>>>;
      }
    : never;
}
