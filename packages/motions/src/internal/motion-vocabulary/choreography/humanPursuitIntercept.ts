import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPursuit,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanStep } from "../../../authoring/AutoMovieMotionHumanStep";
import { RUN_INTERRUPTS } from "../../../compose/locomotion/RUN_INTERRUPTS";
import { RUN_NAME } from "../../../compose/locomotion/RUN_NAME";
import { RUN_YIELDS } from "../../../compose/locomotion/RUN_YIELDS";
import { planRun } from "../../../compose/locomotion/planRun";
import { walkApproachChest } from "../../../compose/locomotion/walkApproachChest";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/*
 * Head a moving person off: a run to where they will be when the runner gets
 * there, stopping at arm's length of that place (the handing gap of
 * `AutoMovieMotionHumanStep.gap`), not to where they are when it begins.
 *
 * The meeting instant is the one at which the run to the person's place at
 * that instant ends at that instant, found by planning the run to where they
 * are at each estimate and taking its end as the next, up to eight times, to
 * within one 24th of a second. Their place is read from their placed actions,
 * so they are composed before the runner. A person the pace does not close on
 * is refused with the last estimate. First pass: one straight run, so the
 * bearing to the person is held only as far as both go straight (Fajen and
 * Warren 2007 describe the curved approach of real interceptions).
 */
export const humanPursuitIntercept: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPursuit.IIntercept> =
  {
    name: "intercept",
    family: RUN_NAME,
    interrupts: RUN_INTERRUPTS,
    yields: RUN_YIELDS,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPursuit.IIntercept>,
    ): IAutoMovieMotionHumanActionPlan => {
      const leader: IAutoMovieMotionHumanPerformerReader = context.performer(
        context.params.target,
      );
      const gap: number =
        AutoMovieMotionHumanStep.gap(
          "handing",
          context.body.measure,
          leader.body.measure,
        ) + walkApproachChest(context.body);
      const here: IAutoMovieVector3 = context.entry.posture.root;
      const pace =
        context.params.pace === undefined
          ? {}
          : { pace: context.params.pace };
      const runTo = (t: number): IAutoMovieMotionHumanActionPlan => {
        const there: IAutoMovieVector3 = leader.root(t).position;
        const far: number = Math.hypot(there.x - here.x, there.z - here.z);
        const short: number = Math.max(0, far - gap) / Math.max(far, 1e-9);
        return planRun({
          ...context,
          params: {
            to: {
              x: here.x + (there.x - here.x) * short,
              y: 0,
              z: here.z + (there.z - here.z) * short,
            },
            face:
              (Math.atan2(there.x - here.x, there.z - here.z) * 180) /
              Math.PI,
            ...pace,
          },
        });
      };
      let meets: number = context.offset;
      let planned: IAutoMovieMotionHumanActionPlan = runTo(meets);
      for (let tries: number = 0; tries < 8; ++tries) {
        const next: number = context.offset + planned.end;
        if (Math.abs(next - meets) < 1 / 24) return planned;
        meets = next;
        planned = runTo(meets);
      }
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "pace",
        value: context.params.pace ?? "run",
        reason: `this pace does not close on ${context.params.target}: after eight estimates the meeting is still moving, last at ${(meets - context.offset).toFixed(2)} s`,
        fix: "choose a faster pace, start nearer, or head off a slower person",
      });
    },
  };
