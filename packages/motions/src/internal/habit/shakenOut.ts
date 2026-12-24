import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import type { IHandPlace } from "../gesture/IHandPlace";
import { handPlace } from "../gesture/handPlace";

/** The stages of an arm that shakes out what burns in its hand, between two instants. */
export function shakenOut(
  side: AutoMovieHumanSide, shake: shakenOut.IShake, start: string, end: string,
): readonly IAutoMovieMotionHumanReach.IStage<string>[] {
  const goal = (place: IHandPlace): IAutoMovieMotionHumanEffectorGoal =>
    ({
      effector: { type: "hand", side, surface: "palm" },
      target: handPlace(side, place),
      align: "frame",
    });
  return [
    { type: "goal", start, goal: goal(shake.at) },
    {
      type: "stroke",
      start,
      end,
      count: shake.count,
      stroke: { type: "between", from: goal(shake.at), to: goal(shake.to) },
    },
  ];
}

/** Companion types of {@link shakenOut}. */
export namespace shakenOut {
  /** Both ends of a shake of the hand and how many there are. */
  export interface IShake {
    readonly at: IHandPlace;
    readonly to: IHandPlace;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;
  }
}
