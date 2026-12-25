import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";

/** `AutoMovieMotionWalk` for the person `a`, whose places count from the begin of the staging. */
export namespace walkWay {
  export type IPlace = AutoMovieMotionWalk.IPlace;
  export type IStep = AutoMovieMotionWalk.IStep;
  export type IBy = AutoMovieMotionWalk.IBy;
  export type IWay = walkHelpers.IWay;
  export type IParts = walkHelpers.IParts;

  export interface IWalk extends Omit<AutoMovieMotionWalk.IWalk, "body"> {
    readonly person?: string;
  }

  export function parts({ person = "a", ...walk }: IWalk): IParts {
    return walkHelpers.parts({ ...walk, body: person, stood: STAGE_START });
  }

  export function foothold(
    side: AutoMovieBodySide, place: IPlace, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">, { person = "a", ...walk }: Pick<IWalk, "by" | "person">,
  ): AutoMovieMotionPassage.ICourse.IContact {
    return walkHelpers.foothold(side, place, span, { ...walk, body: person, stood: STAGE_START });
  }

  /** The act `goes` from the begin of the staging where nothing else is stated. */
  export function walks({ id = "goes", from = STAGE_START, person = "a", ...walk }: IWalk & { readonly id?: string; readonly from?: IAutoMovieInstantReference }): IAutoMovieStagingGroup {
    return AutoMovieMotionWalk.walk({ ...walk, id, location: here(), from, body: person, stood: STAGE_START });
  }

  export const { ROLLS, BACK } = AutoMovieMotionWalk;
  export const { lasts, ends, then, along, turns } = walkHelpers;
}
