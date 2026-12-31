import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { walkSteps } from "../../../internal/test/walkSteps";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { inTurn } from "./inTurn";

/** `AutoMovieMotionWalk` for the person `a`, whose places count from the begin of the staging and whose feet take turns. */
export namespace walkWay {
  export type IPlace = AutoMovieMotionWalk.IPlace;
  export type IStep = walkSteps.IStep;
  export type IBy = AutoMovieMotionWalk.IBy;
  export type IWay = walkSteps.IWay;
  export type IParts = walkHelpers.IParts;

  export interface IWalk extends Omit<AutoMovieMotionWalk.IWalk, "body" | "opening" | keyof walkSteps.ITimes | "lifts" | "on" | "arms">, walkSteps.ITimes {
    readonly person?: string;
    readonly lifts?: number;
    readonly on?: AutoMovieMotionWalk.IWalk["on"];
    readonly arms?: { readonly swings: number; readonly out?: number } | null;
  }

  function resolved({ still = walkSteps.STILL, loads = walkSteps.LOAD, shared = walkSteps.SHARED, lifts = 0.055, bobs = 0.02, on = AutoMovieMotionWalk.ROLLS, arms = { swings: 0.28 }, ...walk }: Omit<IWalk, "person">): Omit<AutoMovieMotionWalk.IWalk, "body"> {
    return { ...walk, ...inTurn(walk.steps), still, loads, shared, lifts, bobs, on, arms: arms === null ? null : { swings: arms.swings, out: arms.out ?? 0.41, ahead: 0.07, back: 0.8 } };
  }

  export function parts({ person = "a", ...walk }: IWalk): IParts {
    return walkHelpers.parts({ ...resolved(walk), body: person, stood: STAGE_START });
  }

  export function foothold(
    side: AutoMovieBodySide, place: IPlace, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">, { person = "a", ...walk }: Pick<IWalk, "by" | "person">,
  ): AutoMovieMotionPassage.ICourse.IContact {
    return walkHelpers.foothold(side, place, span, { ...walk, body: person, stood: STAGE_START });
  }

  /** The act `goes` from the begin of the staging where nothing else is stated. */
  export function walks({ id = "goes", from = STAGE_START, person = "a", ...walk }: IWalk & { readonly id?: string; readonly from?: IAutoMovieInstantReference }): IAutoMovieStagingGroup {
    return AutoMovieMotionWalk.walk({ ...resolved(walk), id, location: here(), from, body: person, stood: STAGE_START });
  }

  export const { ROLLS, BACK } = AutoMovieMotionWalk;
  export const { lasts, ends, then, along, turns } = walkSteps;
}
