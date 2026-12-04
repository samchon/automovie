import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanGait,
  IAutoMovieVector3,
} from "@automovie/interface";
import { WALK_YIELDS } from "../../compose/locomotion/WALK_YIELDS";
import { planHumanGait } from "../../compose/locomotion/planHumanGait";
import { walkCuts } from "../../compose/locomotion/walkCuts";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { HumanGaitMiddle } from "./HumanGaitMiddle";
import { HUMAN_GAIT_DRUNK } from "./HUMAN_GAIT_DRUNK";

/*
 * An intoxicated walk: slow, unsteady in time, wandering off its line and
 * back.
 */
export const humanGaitDrunk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  {
    name: "drunk",
    family: "walk",
    interrupts: walkCuts,
    yields: WALK_YIELDS,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
    ): IAutoMovieMotionHumanActionPlan => {
      const l: number = context.body.measure.hipHeight;
      const from: IAutoMovieVector3 = HumanGaitMiddle(context);
      const to: IAutoMovieVector3 = context.params.to;
      const way: number = Math.hypot(to.x - from.x, to.z - from.z);

      // The wander is laid on a straight way only: waypoints the composition gives are its own path.
      const count: number =
        context.params.via !== undefined || way < 1e-6
          ? 0
          : Math.max(0, Math.round(way / (HUMAN_GAIT_DRUNK.every * l)) - 1);
      const via: IAutoMovieVector3[] = [];
      for (let k: number = 1; k <= count; ++k) {
        const along: number = k / (count + 1);
        const aside: number =
          HUMAN_GAIT_DRUNK.aside * l * (2 * context.random("wander").float(k) - 1);
        via.push({
          x:
            from.x +
            (to.x - from.x) * along -
            ((to.z - from.z) / way) * aside,
          y: 0,
          z:
            from.z +
            (to.z - from.z) * along +
            ((to.x - from.x) / way) * aside,
        });
      }
      return planHumanGait(
        {
          ...context,
          params: { ...context.params, ...(count === 0 ? {} : { via }) },
        },
        {
          gait: {
            ...walkWalking(HUMAN_GAIT_DRUNK.froude),
            unevenness: HUMAN_GAIT_DRUNK.unevenness,
          },
        },
      );
    },
  };
