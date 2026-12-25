import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { outOf } from "../../../internal/whole-body/outOf";
import { footing } from "./footing";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import type { playRows } from "./playRows";

/**
 * The person `a` turns where they stand, one foot after the other: the act `turns`, in which foot
 * number `n`, counted from 1, lands at the moment `land<n>`.
 */
export function turnCase(name: string, { steps, hands, wears, back, also = [] }: turnCase.ITurn): IStagedCase {
  const [[, , first], ...others] = steps;
  const total: number = others.reduce((sum, [, , seconds]) => sum + seconds, 0);
  return handCase(name, {
    back, wears, also, strokes: [{ arrives: turnCase.LOAD + first, lasts: total, hands: hands ?? onSides({}) }],
    stands: () => [AutoMovieMotionPassage.course({
      id: "turns", location: here(), from: STAGE_START,
      balanced: [{ bodies: ["a"], from: "begin", to: "loaded" }, { bodies: ["a"], from: `land${steps.length}`, to: null }],
      beats: [
        beat("still", 0.3), beat("loaded", turnCase.LOAD),
        ...steps.flatMap(([side, degrees, seconds], index) => [
          beat(`mid${index + 1}`, seconds / 2, { named: [{ frame: onPart("a", `${side}Sole`), in: { type: "world" }, place: limbs.legs({ y: 0.055 }), spread: { distance: 0.03, angle: 20 } }] }),
          // The hips face half way between both feet.
          beat(`land${index + 1}`, seconds / 2, { root: { frame: onPart("a"), in: { type: "world" }, place: { x: 0, z: 0 }, facing: (degrees + (steps[index - 1]?.[1] ?? 0)) / 2, spread: { distance: 0.06, angle: 15 } } }),
        ]),
        beat("closed", 0.3, { root: { frame: onPart("a"), in: { type: "world" }, place: { x: 0, z: 0 }, facing: steps.at(-1)![1], spread: { distance: 0.04, angle: 8 } } }),
      ],
      contacts: SIDES.flatMap((side): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
        const own = steps.flatMap(([foot, degrees], index) => (foot === side ? [{ degrees, index }] : []));
        const leaves = (index: number | undefined): string | null => (index === undefined ? null : index === 0 ? "loaded" : `land${index}`);
        return [
          ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: leaves(own[0]?.index), sets: null })),
          ...own.map(({ degrees, index }, order) => ({ a: under(side, degrees), b: onPart("a", `${side}Sole`), hold: FLAT, from: `land${index + 1}`, to: leaves(own[order + 1]?.index), sets: null })),
        ];
      }),
    })],
  });
}
export namespace turnCase {
  /** A turn on both feet. */
  export interface ITurn {
    /**
     * The foot, the degrees to which it comes down, counted to the left from the begin, and the
     * seconds of the step. No foot goes by more than half a turn.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Where the hands are as the first foot lands and until the last one does. They hang when absent. */
    readonly hands?: handCase.IStroke["hands"];
    readonly wears?: playRows.IShown;

    /** Seconds in which the hands go back. `null`, they stay. */
    readonly back: number | null;

    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  export type IStep = readonly [side: AutoMovieBodySide, degrees: number, seconds: number];

  /** Seconds in which the weight leaves the first foot. */
  export const LOAD: number = 0.2;
}

/** Where a sole lies on the ground when the person faces so many degrees to the left. */
function under(side: AutoMovieBodySide, degrees: number): IAutoMovieFrameReference {
  return shifted(shifted({ type: "world" }, undefined, turnedBy("y", degrees)), { x: limbs.stance(0.5 * outOf(side)), z: limbs.leg(0.045) });
}

const nearly = bounded(10);
const FLAT: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: nearly, turnY: nearly, turnZ: nearly };
