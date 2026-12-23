import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";

/** Which way a fighter steps, seen from the stance. */
export type FightStepDirection = "forward" | "back" | "left" | "right";

/** The clearance of a low, quick step. */
export const FIGHT_LIFT = { shares: { ankleHeight: 0.6 } } as const;

/**
 * The footfalls of steps that keep a stance: the foot on the side of the way goes first
 * and the other one follows by the same length.
 *
 * @param lead The leading side of the stance.
 * @param p The way, how many steps and how long each is.
 * @returns The clock, whose last landing is `set`, and the footfalls on it.
 */
export function fightSteps(lead: AutoMovieHumanSide, p: fightSteps.IProps): fightSteps.IFeet {
  const first: AutoMovieHumanSide = p.direction === "forward" ? lead
    : p.direction === "back" ? AutoMovieMotionHumanSide.other(lead) : p.direction;
  const follow = AutoMovieMotionHumanSide.other(first);
  const way: 1 | -1 = p.direction === "forward" || p.direction === "left" ? 1 : -1;
  const sole = (side: AutoMovieHumanSide, step: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "stance",
    [p.direction === "forward" || p.direction === "back" ? "z" : "x"]: { shares: { shoulderHalfWidth: way * p.length * step } },
  });
  const steps = Array.from({ length: p.steps }, (_, i) => i + 1);
  return {
    phases: steps.flatMap((step) => [
      { name: `lead${step}`, length: p.seconds, fixed: true, event: false },
      { name: `follow${step}`, length: p.seconds, fixed: true, event: false },
    ]),
    footfalls: steps.flatMap((step) => [
      { side: first, leave: `lead${step}`, time: `follow${step}`, point: "sole", target: sole(first, step) },
      {
        side: follow, leave: `follow${step}`, time: step === p.steps ? "set" : `lead${step + 1}`,
        point: "sole", target: sole(follow, step),
      },
    ]),
  };
}

/** Companion types of {@link fightSteps}. */
export namespace fightSteps {
  export interface IProps {
    direction: FightStepDirection;

    /**
     * How many steps.
     *
     * @minimum 1
     * @multipleOf 1
     */
    steps: number;

    /**
     * How long one step is, in half shoulder widths.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Seconds each foot is on its way.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  export interface IFeet {
    phases: IAutoMovieMotionHumanPhases.IPhase<string>[];
    footfalls: IAutoMovieMotionHumanBase.IFootfall<string>[];
  }
}
