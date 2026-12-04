import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPursuit,
  IAutoMovieVector3,
} from "@automovie/interface";
import { RUN_INTERRUPTS } from "../../../compose/locomotion/RUN_INTERRUPTS";
import { RUN_NAME } from "../../../compose/locomotion/RUN_NAME";
import { RUN_YIELDS } from "../../../compose/locomotion/RUN_YIELDS";
import { planRun } from "../../../compose/locomotion/planRun";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_PURSUIT_FLIGHT } from "./HUMAN_PURSUIT_FLIGHT";

/*
 * Run straight away from a person: a run to the point `metres` from where the
 * performer stands, on the line from the person through the performer.
 * Glances back are a look performed over it.
 */
export const humanPursuitFlee: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPursuit.IFlee> =
  {
    name: "flee",
    family: RUN_NAME,
    interrupts: RUN_INTERRUPTS,
    yields: RUN_YIELDS,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPursuit.IFlee>,
    ): IAutoMovieMotionHumanActionPlan => {
      const metres: number =
        context.params.metres ?? HUMAN_PURSUIT_FLIGHT * context.body.measure.hipHeight;
      AutoMovieMotionHumanRefusal.Bound.above("metres", metres, 0, "m");
      const threat: IAutoMovieVector3 = context.prepareAim({
        kind: "person",
        subject: context.params.from,
        region: "sternum",
      })(context.offset).point;
      const here: IAutoMovieVector3 = context.entry.posture.root;
      const away: number = Math.hypot(here.x - threat.x, here.z - threat.z);
      if (away < 1e-6)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "from",
          value: context.params.from,
          reason: `the performer stands where ${context.params.from} does, so no direction leads away`,
          fix: "flee from a person who stands somewhere else",
        });
      return planRun({
        ...context,
        params: {
          to: {
            x: here.x + ((here.x - threat.x) / away) * metres,
            y: 0,
            z: here.z + ((here.z - threat.z) / away) * metres,
          },
          ...(context.params.pace === undefined
            ? {}
            : { pace: context.params.pace }),
        },
      });
    },
  };
