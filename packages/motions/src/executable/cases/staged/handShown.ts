import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import { digitBends } from "./digitBends";

/** The digits of one hand of any person take a shape and keep it: the act `<person> <side> <shape>` when no id is given. */
export function handShown({ person = "a", side = "right", shape, id = `${person} ${side} ${shape}`, from, arrives = 0.2, lasts }: handShown.IHand): IAutoMovieStagingGroup {
  return AutoMovieMotionPosture.show({ id, location: here(), from, bends: digitBends(person, side, shape), arrives, lasts });
}
export namespace handShown {
  /** Whose hand shows what, and when. */
  export interface IHand extends Pick<IAutoMovieMotionStart, "from">, Pick<AutoMovieMotionPosture.IShow, "lasts"> {
    /** The person `a` when absent. */
    readonly person?: string;

    /** The right hand when absent. */
    readonly side?: AutoMovieHumanSide;
    readonly shape: keyof typeof FINGERS;
    readonly id?: string;

    /** A fifth of a second when absent. */
    readonly arrives?: AutoMovieMotionPosture.IShow["arrives"];
  }
}
