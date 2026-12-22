import type { IAutoMovieCompilerRegistry as Registry, IAutoMovieResult } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGaitEvent } from "../human-gait/IGaitEvent";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import { layTreads } from "../human-gait/layTreads";
import { planStairs } from "../human-gait/planStairs";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import type { ITravelPlan } from "../human-travel/ITravelPlan";
import { playGait } from "../human-travel/playGait";
import { motionFinding } from "../motion/motionFinding";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";

/** A flight as steps with its own clock, in seconds from the climb's start. */
interface IStairs {
  travel: ITravelPlan;
  clock: Pick<IPhasePlan, "seconds" | "events"> & { anchors: Readonly<Record<string, number>> };
}

/** Plan the flight of stairs that a part describes, from where the body stands. */
export function prepareStairs(
  { props }: Extract<IHumanAction.Part, { type: "stepClimb" }>, { entry, body }: Pick<IStanceMeasure, "entry" | "body">,
): IAutoMovieResult<IStairs, Registry.IRelative<string>, null> {
  const { count, steps, pattern = "stepOverStep", end, on, rail, lead = "right", direction = "up",
    riser = 0.17, tread = 0.28, start = 0.05 } = props;
  const errors: Registry.IRelative<string>[] = [];
  function refuse(kind: string, path: readonly string[], value: string | number | null, expected: string, reason: string, fix: string): void {
    errors.push(motionFinding("motion.stepClimb", kind, ["props", ...path], value, expected, reason, fix));
  }
  if (!Number.isInteger(count) || count < 1)
    refuse("parameter", ["count"], count, "a positive whole number of treads", "The flight cannot be enumerated.", "Count its treads.");
  if (!end || end === "start" || end === "end" || /^(toeOff|treadContact)[1-9]\d*$/.test(end))
    refuse("reference", ["end"], end, "a distinct landing instant", "The landing must separate the climb from settling.", "Name the last landing.");
  if (rail)
    refuse("service", ["rail"], rail.point, "a climb with free hands", "No law slides a hand along a bar.", "Leave the rail out.");
  if (!steps)
    refuse("service", ["steps"], null, "the stair gait and sole margins", "The dimensions do not give the clearance over the edges.",
      "Declare the stepping period, swing share, settle, clearance and setback.");
  const lengths: readonly (readonly [path: readonly string[], value: number, least: boolean])[] = [
    [["riser"], riser, riser > 0], [["tread"], tread, tread > 0], [["start"], start, start >= 0],
    ...(steps ? [
      [["steps", "period"], steps.period, steps.period > 0], [["steps", "swing"], steps.swing, steps.swing > 0 && steps.swing < 1],
      [["steps", "settle"], steps.settle, steps.settle > 0], [["steps", "clearance"], steps.clearance, steps.clearance > 0],
      [["steps", "edge"], steps.edge, steps.edge >= 0],
    ] as const : []),
  ];
  for (const [path, value, admitted] of lengths)
    if (!admitted) refuse("range", path, value, "a value in its declared range", "The flight has no such " + path.at(-1) + ".", "Correct it.");
  if (errors.length || !steps) return { success: false, value: null, errors };

  const planned: ReturnType<typeof planStairs> = planStairs({ entry, body, pattern, lead, steps, clearance: steps.clearance,
    treads: layTreads({ entry, body, count, riser, tread, start, direction }) });
  if (!planned.success) return planned;
  const plan: IGaitPlan = planned.value;
  const anchors: Record<string, number> = Object.fromEntries(plan.events.map(({ name, second }: IGaitEvent): [string, number] => [name, second]));
  anchors[end] = plan.events.at(-1)!.second;
  return { success: true, value: {
    travel: playGait({ root: entry.root, plan, ...(on !== undefined && { on }) }),
    clock: { seconds: plan.seconds, anchors, events: plan.events.map(({ name, second }: IGaitEvent) => ({ name, filmSecond: second })) },
  } };
}
