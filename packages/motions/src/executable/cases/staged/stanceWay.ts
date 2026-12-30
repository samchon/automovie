import type { AutoMovieBodySide, IAutoMovieDirections } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { GROUND_TOP } from "./GROUND_TOP";
import type { setCase } from "./setCase";
import { stanceWays } from "../../../internal/whole-body/stanceWays";
import { sized } from "../../../internal/whole-body/sized";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type ISpan = Pick<IContact, "from" | "to" | "sets">;

/** The way of the person `a` from standing into another stance, one foot after the other, for the positions of `setCase`. */
export namespace stanceWay {
  /** Where a foot goes. */
  export interface IFoot {
    /** To the left and ahead of where it stood. */
    readonly x?: number;
    readonly z?: number;

    /** Degrees by which its toes turn to the left. */
    readonly turn?: number;
  }

  /** A stance. */
  export interface IStance {
    /** What the places of the feet are counted in, such as a leg of the person. Metres of the scene when absent. */
    readonly by?: sized.ISpan | null;

    /** Where each foot goes. An absent one stays. */
    readonly left?: IFoot;
    readonly right?: IFoot;

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Hips, chest and arms in the stance. */
    readonly pose: setCase.IPose;
  }

  /** The way into it. */
  export interface IWay extends Omit<stanceWays.IWay, "positions"> {
    readonly positions: readonly setCase.IPosition[];
  }

  /** Steps into a stance. */
  export function into({ by = null, left, right, first = "right", ...stance }: IStance): IWay {
    const goes = ({ turn = 0, ...place }: IFoot) => ({ ...sized.place(by, place), turn });
    // The ways hand on the hands that the pose states.
    return WAYS.into({ ...stanceWays.STEPS, seconds: { ...stanceWays.STEPS.seconds, ...(left === undefined && right === undefined ? { settles: 0.8 } : {}) }, ...stance, first, ...(left === undefined ? {} : { left: goes(left) }), ...(right === undefined ? {} : { right: goes(right) }) }) as IWay;
  }

  /** The whole sole at a place, turned. The place counts in metres of the scene or in a length of the body. */
  export function placed(side: AutoMovieBodySide, { turn, ...place }: IFoot, span: ISpan, by: sized.ISpan | null = null): IContact {
    return WAYS.placed(side, { ...sized.place(by, place), ...(turn === undefined ? {} : { turn }) }, span);
  }

  /** A part of a foot stays on the ground where it is at the begin of the span, while the rest may come up. */
  export function stays(part: string, span: ISpan, turns: boolean = false): IContact {
    const kept: IAutoMovieDirections = keptFrom(span.from === "begin" ? STAGE_START : at(`set/${span.from}`));
    return { a: GROUND_TOP, b: onPart("a", part), hold: { ...kept, turnX: OPEN, ...(turns ? { turnY: OPEN } : {}) }, ...span };
  }
}

const WAYS = stanceWays({ body: "a", stood: STAGE_START });
