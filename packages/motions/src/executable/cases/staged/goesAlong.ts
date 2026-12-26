import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { gaitOf } from "./gaitOf";

/**
 * A person who stands walks some steps of the scene and stands again, whatever the hands do
 * meanwhile. Something else has borne them until the act begins.
 *
 * The last foot closes up to the one before, so the way is one step shorter than their number.
 * Foot number `n`, counted from 1, leaves the ground at the moment `off<n>` and lands at
 * `land<n>`. The feet stay where they came to until the staging ends.
 */
export function goesAlong({ person = "a", id, from, seconds, carries = [], ...way }: goesAlong.IWalk): IAutoMovieStagingGroup {
  return AutoMovieMotionWalk.walk({
    id, location: here(), from, stood: STAGE_START, body: person, by: "scene", steps: stepsOf({ ...way, seconds }), seconds,
    still: 0, loads: walkHelpers.LOAD, shared: walkHelpers.SHARED, lifts: 0.055, on: AutoMovieMotionWalk.ROLLS, arms: null, carries, hold: gaitOf.LEVEL,
  });
}
export namespace goesAlong {
  /** How a person goes. */
  export interface IWalk {
    /** The person `a` when absent. */
    readonly person?: string;

    /** Id of the act. */
    readonly id: string;

    /** When the weight begins to leave the first foot. The person has stood still until then. */
    readonly from: IAutoMovieInstantReference;

    /** Direction of the way to the left of the person and ahead. Straight ahead when absent. */
    readonly way?: { readonly x?: number; readonly z?: number };

    /** Where the way leads after so many metres, for one that turns or rises. It is straight along `way` when absent. */
    readonly course?: (metres: number) => IPlace;

    /** Metres of one step. */
    readonly step: number;

    /**
     * Number of steps.
     *
     * @minimum 2
     */
    readonly steps: number;

    /** Seconds from the landing of one foot to that of the other. */
    readonly seconds: number;

    /** The same for each step in turn where they differ. */
    readonly paces?: readonly number[];

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieBodySide;

    /** Bodies that the person carries, whose weight counts for the balance. */
    readonly carries?: readonly string[];
  }

  /**
   * A place of a way: metres to the left and ahead of where the person stood and by which the
   * ground is higher there, degrees by which the way has turned to the left, and those of its slope.
   */
  export interface IPlace extends Pick<AutoMovieMotionWalk.IStep, "y" | "turn" | "slope"> {
    readonly x: number;
    readonly z: number;
  }

  /** Seconds that a walk takes. */
  export function lasts({ steps, seconds, paces = [] }: Pick<IWalk, "steps" | "seconds" | "paces">): number {
    const { LOAD, SHARED } = walkHelpers;
    return Array.from({ length: steps }, (_, index) => (paces[index] ?? seconds) * (index === 0 ? 1 - SHARED : 1)).reduce((sum, own) => sum + own, LOAD);
  }
}

/** The footfalls of the way, the last one beside the one before. */
function stepsOf({ way: { x = 0, z = 0 } = { z: 1 }, course = (metres) => ({ x: metres * x, z: metres * z }), step, steps, seconds, paces, first = "right" }: Omit<goesAlong.IWalk, "person" | "id" | "from" | "carries">): readonly AutoMovieMotionWalk.IStep[] {
  return Array.from({ length: steps }, (_, index) => ({
    ...course(Math.min(index + 1, steps - 1) * step), side: (index % 2 === 0) === (first === "left") ? "left" : "right", seconds: paces?.[index] ?? seconds,
  }));
}
