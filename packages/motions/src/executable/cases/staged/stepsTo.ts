import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { limbs } from "./limbs";
import type { sized } from "../../../internal/whole-body/sized";

/**
 * The person `a`, who has stood until then, puts one foot after the other on stated places: up a
 * step, over a gap, round a corner or behind something that moves.
 *
 * Step number `n`, counted from 1, leaves at the moment `off<n>`, passes at `mid<n>` and lands at
 * `land<n>`. A foot stays where it landed until it leaves again. The last two feet bear the person
 * to the end.
 */
export function stepsTo({ id, from, steps, seconds, ground = onPart("ground", "top"), rests = stood }: stepsTo.IWay): IAutoMovieStagingGroup {
  /** Where a foot stands before a step. */
  const before = (side: AutoMovieHumanSide, index: number): IAutoMovieFrameReference => steps.slice(0, index).filter((step) => step.side === side).at(-1)?.to ?? rests(side);
  const next = (side: AutoMovieHumanSide, index: number): string | null => {
    const later: number = steps.findIndex((step, at) => at >= index && step.side === side);
    return later < 0 ? null : `off${later + 1}`;
  };
  const between = (a: IAutoMovieFrameReference, b: IAutoMovieFrameReference, share: number = 0.5): IAutoMovieFrameReference => ({ type: "between", members: [{ frame: a, weight: 1 - share }, { frame: b, weight: share }] });
  const swing: number = ((1 - SHARED) * seconds) / 2;
  const first = beat("off1", steps[0].waits ?? LOAD);
  return AutoMovieMotionPassage.course({
    id, location: here(), from,
    balanced: [{ bodies: ["a"], from: "begin", to: "off1" }, { bodies: ["a"], from: `land${steps.length}`, to: null }],
    beats: [
      first,
      ...steps.flatMap(({ side, to, waits = SHARED * seconds, lift = limbs.leg(0.055), leans }, index) => [
        ...(index === 0 ? [] : [beat(`off${index + 1}`, waits)]),
        beat(`mid${index + 1}`, swing, {
          sets: `off${index + 1}`, named: [{ frame: onPart("a", `${side}Sole`), in: between(before(side, index), to), place: { x: 0, y: lift, z: 0 }, spread: { distance: 0.04, angle: 25 } }],
        }),
        beat(`land${index + 1}`, swing, { root: { frame: onPart("a"), in: between(before(OTHER[side], index), to, leans), place: { x: 0, z: 0 }, facing: 0, spread: { distance: 0.1, angle: 20 } } }),
      ]),
    ],
    contacts: [
      ...SIDES.map((side) => ({ a: ground, b: onPart("a", `${side}Sole`), hold: keptFrom(STAGE_START), from: "begin", to: next(side, 0), sets: null })),
      ...steps.map(({ side, to }, index) => ({ a: to, b: onPart("a", `${side}Sole`), hold: LEVEL, from: `land${index + 1}`, to: next(side, index + 1), sets: null })),
    ],
  });
}
export namespace stepsTo {
  /** A way over places. */
  export interface IWay {
    /** Id of the act. */
    readonly id: string;

    /** When the weight begins to leave the first foot. */
    readonly from: IAutoMovieInstantReference;

    /**
     * The steps in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Seconds from one landing to the next, where no step waits. */
    readonly seconds: number;

    /** What bears both feet at the begin. The ground when absent. */
    readonly ground?: IAutoMovieFrameReference;

    /** Where a sole is at the begin, on something that moves. Where it was in the world when absent. */
    readonly rests?: (side: AutoMovieHumanSide) => IAutoMovieFrameReference;
  }

  /** One step. */
  export interface IStep {
    /** The foot. */
    readonly side: AutoMovieHumanSide;

    /** Where the middle of the sole comes to, with `+Y` up and `+Z` the way the toes look. */
    readonly to: IAutoMovieFrameReference;

    /** Seconds for which both feet stand before it. */
    readonly waits?: number;

    /** How far the foot is above the middle of both places as it passes. About a twentieth of a leg when absent. */
    readonly lift?: sized.ILength;

    /** Share of the way from the other foot to this one at which the hips are when it lands. A half when absent. */
    readonly leans?: number;
  }

  /** Seconds from the begin to a landing, the last one when no number is stated. */
  export function lasts({ steps, seconds }: Pick<IWay, "steps" | "seconds">, count: number = steps.length): number {
    return steps.slice(0, count).reduce((sum, { waits }, index) => sum + (waits ?? (index === 0 ? LOAD : SHARED * seconds)) + (1 - SHARED) * seconds, 0);
  }
}

function stood(side: AutoMovieHumanSide): IAutoMovieFrameReference {
  return facing(held(onPart("a", `${side}Sole`), STAGE_START));
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const OTHER = { left: "right", right: "left" } as const;
/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;
const ZERO = { type: "held", value: 0 } as const;
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(15), turnZ: bounded(10) };
