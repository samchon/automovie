import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";

/**
 * A person who stands walks some steps and stands again, whatever the hands do meanwhile.
 *
 * The last foot closes up to the one before, so the way is one step shorter than their number.
 * Foot number `n`, counted from 1, leaves the ground at the moment `off<n>` and lands at
 * `land<n>`. The feet stay where they came to until the staging ends.
 */
export function goesAlong({ person = "a", id, from, way = { z: 1 }, step, steps, seconds, first = "right", carries = [] }: goesAlong.IWalk): IAutoMovieStagingGroup {
  const each: readonly number[] = Array.from({ length: steps }, (_, index) => index + 1);
  const footed = (index: number): AutoMovieHumanSide => ((Math.abs(index) % 2 === 1) === (first === "left") ? "left" : "right");
  const gone = (index: number): number => (index <= 0 ? 0 : Math.min(index, steps - 1) * step);
  /** The hips are between both feet at a landing. */
  const middle = (landing: number): number => (gone(landing - 1) + gone(landing)) / 2;
  const along = (metres: number) => ({ x: metres * (way.x ?? 0), z: metres * (way.z ?? 0) });
  const hips = (metres: number, y: number): IAutoMovieMotionPlacing =>
    ({ frame: onPart(person), in: held(onPart(person), STAGE_START), place: { ...along(metres), y }, facing: 0, spread: { distance: 0.04, angle: 8 } });
  const raised = (index: number): IAutoMovieMotionPlacing => {
    const sole = onPart(person, `${footed(index)}Sole`);
    return { frame: sole, in: facing(held(sole, STAGE_START)), place: { ...along((gone(index - 2) + gone(index)) / 2), y: 0.05 }, spread: { distance: 0.03, angle: 20 } };
  };
  const stands = (index: number): readonly AutoMovieMotionPassage.ICourse.IContact[] => FOOT_PARTS.map((part) => {
    const sole = onPart(person, `${footed(index)}${part}`);
    const { x, z } = along(gone(index));
    return {
      // The outward normal of a sole looks down, so its +X goes to the right of the person.
      a: facing(shifted(held(sole, STAGE_START), { x: -x, y: 0, z })), b: sole, hold: LEVEL, sets: null,
      from: index <= 0 ? "begin" : `land${index}`, to: index + 2 > steps ? null : `off${index + 2}`,
    };
  });
  const lowers: number = -0.015 - 0.11 * step * step;
  const swings: number = ((1 - SHARED) * seconds) / 2;
  return AutoMovieMotionPassage.course({
    id, location: here(), from, contacts: [-1, 0, ...each].flatMap(stands),
    balanced: [{ bodies: [person, ...carries], from: "begin", to: "off1" }, { bodies: [person, ...carries], from: `land${steps}`, to: null }],
    beats: [
      beat("off1", LOAD),
      ...each.flatMap((index) => [
        ...(index === 1 ? [] : [beat(`off${index}`, SHARED * seconds)]),
        beat(`mid${index}`, swings, { named: [raised(index)], root: hips((middle(index - 1) + middle(index)) / 2, lowers + 0.025), ...(index === 1 ? { sets: "off1" } : {}) }),
        beat(`land${index}`, swings, { root: hips(middle(index), index === steps ? 0 : lowers) }),
      ]),
    ],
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

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Bodies that the person carries, whose weight counts for the balance. */
    readonly carries?: readonly string[];
  }

  /** Seconds that a walk takes. */
  export function lasts({ steps, seconds }: Pick<IWalk, "steps" | "seconds">): number {
    return LOAD + steps * seconds - SHARED * seconds;
  }
}

/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;

const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(15), turnZ: bounded(10) };
