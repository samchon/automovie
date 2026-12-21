import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieCompilerRegistry as Registry, IAutoMovieResult } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelInput } from "./ITravelInput";
import { prepareTravelClock } from "./prepareTravelClock";

/** Bind a placed walking window to the same measured steps used by an untimed walk. */
export function prepareWindowTravel(
  part: Extract<IHumanAction.Part, { type: "stepLocomote" }> | ITravelInput["part"], phases: IPhasePlan,
  entry: ITravelInput["entry"] | undefined, measure: ITravelInput["measure"],
): IAutoMovieResult<{ route: ITravelInput["part"]; clock: ITravelClock }, Registry.IRelative<string>, null> {
  const first = phases.instants.find((i) => i.name === part.props.start)?.filmSecond;
  const last = phases.instants.find((i) => i.name === part.props.end)?.filmSecond;
  if (!entry || first === undefined || last === undefined || !(last > first))
    return motionFailure("motion.travel", "timing", part.props.start, "an entered route with an ordered window",
      "Both movement boundaries must be placed before fitting steps.");
  if (part.type === "travel") return fit(part, entry, measure, last - first);
  const p = part.props;
  const fixed = p.facing && p.facing !== "path" ? p.facing : undefined;
  const goal = p.path?.at(-1);
  if (p.mode !== "walk" || p.straight || p.within || p.cycles !== undefined ||
      p.speed !== undefined || p.entry === "moving" || p.stop === "moving" || p.lead || p.ground ||
      p.medium?.length || p.load || p.profile || p.entrain || (p.turn && p.turn !== "step") ||
      (fixed && fixed.type !== "yaw") || (!goal && !fixed && p.face === undefined))
    return motionFailure("motion.travel", "service", p.mode, "a level walk or stepped turn between rests",
      "The timed route needs an additional gait, terrain or facing law.");
  const arrival = p.face !== undefined ? { type: "yaw" as const, yaw: p.face } : fixed ?? "path";
  const route: ITravelInput["part"] = { type: "travel", props: {
    target: { type: "world", transform: { position: goal ?? entry.position, rotation: Q.identity() } },
    via: p.path?.slice(0, -1).map((position) => ({ type: "world", transform: { position, rotation: Q.identity() } })),
    arrivalFacing: arrival, facing: goal ? fixed : undefined, start: p.start, end: p.end,
    armSwing: p.armSwing, elbows: p.elbows, stride: p.stride,
  } };
  return fit(route, entry, measure, last - first);
}

function fit(route: ITravelInput["part"], entry: ITravelInput["entry"], measure: ITravelInput["measure"],
  seconds: number): ReturnType<typeof prepareWindowTravel> {
  const planned = prepareTravelClock({ part: route, entry, measure });
  if (!planned.success) return planned;
  const plan = planned.value;
  const source = plan.spans ?? [plan];
  if (!Number.isFinite(seconds) || (seconds < plan.seconds && !source.every((s) => s.turn)))
    return motionFailure("motion.travel", "timing", seconds, "a window covering the measured step sequence",
      "The requested interval would accelerate the measured gait beyond its planned cadence.");
  if (plan.seconds === seconds) return { success: true, value: { route, clock: plan } };
  // A timed turn specifies its own yaw rate. Preserve the measured
  // distribution of turns and contacts along the path.
  // Form each shared boundary once and assign the final endpoint exactly.
  const steps: ITravelClock["footfalls"][number][] = [];
  const spans: ITravelClock[] = [];
  let elapsed = 0, start = 0;
  for (const span of source) {
    elapsed += span.seconds;
    const end = elapsed === plan.seconds ? seconds : seconds * (elapsed / plan.seconds);
    const duration = end - start;
    const footfalls = span.footfalls.map((step) => {
      const leave = duration * (step.leave / span.seconds);
      const time = step.time === span.seconds ? duration : duration * (step.time / span.seconds);
      if (source.length > 1) steps.push({ ...step, leave: start + leave, time: time === duration ? end : start + time });
      return { ...step, leave, time };
    });
    if (!footfalls.every((step) => step.leave < step.time && 3 / (step.time - step.leave) <= Number.MAX_VALUE))
      return motionFailure("motion.travel", "timing", seconds, "distinct swing boundaries",
        "The placed window cannot resolve the individual footfalls.");
    spans.push({ ...span, footfalls, seconds: duration, period: duration * (span.period / span.seconds) });
    start = end;
  }
  return { success: true, value: { route, clock: spans.length === 1 ? spans[0]! :
    { ...spans[0]!, seconds, exit: plan.exit, spans, footfalls: steps } } };
}
