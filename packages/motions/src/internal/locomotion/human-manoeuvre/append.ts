import type { IAutoMovieMotionHumanManoeuvre, IAutoMovieVector3, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { humanGaitDoubleTime } from "../humanGaitDoubleTime";
import { humanGaitMarch } from "../humanGaitMarch";
import { run } from "../run";
import { walk } from "../walk";

import type { IManoeuvreTravel } from "./IManoeuvreTravel";

/**
 * Append a member's part to its chain: its travel synced to the word plus its
 * drill delay, then its arrival posture.
 * Parameter chain: The member's chain.
 * Parameter part: Its part.
 * Parameter manoeuvre: The manoeuvre.
 * Returns: The chain.
 */
export function append<C extends AutoMovieMotionHumanChainCore>(
  chain: C,
  part: IAutoMovieMotionHumanManoeuvre.IPart,
  manoeuvre: IAutoMovieMotionHumanManoeuvre,
): C {
  const gait =
    manoeuvre.gait === "double"
      ? humanGaitDoubleTime
      : manoeuvre.gait === "walk"
        ? walk
        : manoeuvre.gait === "run"
          ? run
          : humanGaitMarch;
  const to: IAutoMovieVector3 = part.via[part.via.length - 1]!;
  const travelled: C = chain
    .play({
      name: gait.name,
      template: (
        context: IAutoMovieMotionHumanActionContext<IManoeuvreTravel>,
      ): IAutoMovieMotionHumanPrepared => {
        const plan: IAutoMovieMotionHumanActionPlan = gait.plan(context);
        const motion = planHumanAction(plan, context);
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "travel", length: motion.end, fixed: true, event: false },
          ],
        });
        const yields = plan.yields ?? gait.yields;
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases: { ...phases, events: () => [] },
          base: prepareHumanPlan(motion),
          parts: [],
          interrupts: gait.interrupts,
          ...(gait.family === undefined ? {} : { family: gait.family }),
          ...(yields === undefined ? {} : { yields }),
          ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
        });
      },
      params:
        part.station === undefined
          ? {
              to,
              ...(part.via.length > 2 ? { via: part.via.slice(1, -1) } : {}),
              face: part.face,
            }
          : { to, face: part.face, station: part.station },
    })
    .sync({
      ...manoeuvre.on,
      offset: (manoeuvre.on.offset ?? 0) + part.delay,
    });
  return part.arrive === "kneel"
    ? travelled.play({
        name: "kneel",
        template: AutoMovieMotionHumanEveryday.kneel,
        params: { rise: false },
      })
    : travelled;
}
