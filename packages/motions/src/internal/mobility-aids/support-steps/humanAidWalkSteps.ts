import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanVariationDrawDisc } from "../../../compose/internal/humanVariationDrawDisc";
import { HumanSkill } from "../../../skill/internal/HumanSkill";

/*
 * The aided walk's steps.
 */
export namespace humanAidWalkSteps {
  /* The skill and draw streams the station preparation reads. */
  export type Context = Pick<
    IAutoMovieMotionHumanActionContext,
    "skill" | "random"
  >;

  /*
   * The share of a cane or crutch station's time that its user stands on
   * both feet before stepping, novice and elite (provisional: no study
   * measuring it was located; a novice moves the aid and then the
   * opposite foot, a skilled walker both at once, as skill turns sequential
   * sub-movements into one coordinated movement, Fitts and Posner 1967).
   */
  export const SETTLE: readonly [novice: number, elite: number] = [0.15, 0];

  /*
   * One station's durations on the feet.
   */
  export interface ISteps {
    /*
     * Duration on both feet as the station opens: a walker frame's first
     * third, and none for a skilled cane or crutch user.
     */
    settle: number;

    /*
     * Duration of the lead step.
     */
    lead: number;

    /*
     * Duration of the trailing step.
     */
    trail: number;
  }

  /*
   * Where a stepping foot lands: its authored mark moved by endpoint scatter,
   * `HumanSkill.scatter` of the step's distance over its swing (Schmidt et al.
   * 1979), drawn on a disc of `HUMAN_VARIATION_DRAW_TRUNCATE`
   * spreads on the floor.
   * The skill fixes the scatter's impulse; the step fixes the draw, the marks
   * and the duration.
   * Parameter context: The walk's skill and draw streams.
   * Returns: The reader of the mark the foot lands on, world metres, from the
   * station's place in the route, the stepping foot, where the foot stood and
   * the authored mark, world metres, and the step's duration; its swing is
   * two thirds of it.
   */
  export function prepareLand(
    context: Context,
  ): (
    index: number,
    side: AutoMovieHumanSide,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    duration: number,
  ) => IAutoMovieVector3 {
    const scatter: ReturnType<typeof HumanSkill.prepareScatter> =
      HumanSkill.prepareScatter(context.skill);
    return (
      index: number,
      side: AutoMovieHumanSide,
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      duration: number,
    ): IAutoMovieVector3 => {
      const spread: number = scatter(
        Math.hypot(to.x - from.x, to.z - from.z),
        (2 * duration) / 3,
      );
      const [x, z]: [number, number] = humanVariationDrawDisc({
        random: context.random(`land${index}/${side}`),
        index: 0,
      });
      return AutoMovieEngineVector3.add(to, {
        x: spread * x,
        y: 0,
        z: spread * z,
      });
    };
  }
}
