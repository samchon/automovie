import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelInput } from "./ITravelInput";
import { planWalkableRoute } from "./planWalkableRoute";
import { prepareTravelClock } from "./prepareTravelClock";
import { scaleTravelClock } from "./scaleTravelClock";

/** Bind a placed walking window to the same measured steps used by an untimed walk. */
export function prepareWindowTravel(
  part: Extract<IHumanAction.Part, { type: "stepLocomote" }> | ITravelInput["part"], phases: IPhasePlan,
  entry: ITravelInput["entry"] | undefined,
  measure: (ITravelInput["measure"] & Parameters<typeof planWalkableRoute>[3]) | undefined,
  context?: { readonly performer: string; readonly act: string; readonly instance: number },
  resolved?: ITravelInput["resolved"],
): IAutoMovieResult<{ route: ITravelInput["part"]; clock: ITravelClock }, Registry.IRelative<string>, null> {
  const first = phases.instants.find((i) => i.name === part.props.start)?.filmSecond;
  const last = phases.instants.find((i) => i.name === part.props.end)?.filmSecond;
  if (!entry || first === undefined || last === undefined || !(last > first))
    return motionFailure("motion.travel", "timing", part.props.start, "an entered route with an ordered window",
      "Both movement boundaries must be placed before fitting steps.");
  if (part.type === "travel") {
    if (part.props.pass) {
      const { pass, ...rest } = part.props;
      const passAt = phases.instants.find((i) => i.name === pass.time)?.filmSecond;
      if (passAt === undefined || !(first < passAt && passAt < last))
        return motionFailure("motion.travel", "timing", pass.time, "an intermediate stop inside the travel window",
          "The intermediate stop instant must lie strictly between start and end.", ["props", "pass", "time"]);
      const leg1Route: ITravelInput["part"] = {
        type: "travel",
        props: { ...rest, target: pass.target, arrivalFacing: undefined, via: undefined },
      };
      const leg1Window = passAt - first;
      const leg1 = fit(leg1Route, entry, measure, leg1Window, undefined, true);
      if (!leg1.success) return leg1;
      const leg2Route: ITravelInput["part"] = { type: "travel", props: { ...rest } };
      const leg2Window = last - passAt;
      const leg2 = fit(leg2Route, leg1.value.clock.exit, measure, leg2Window, resolved, true);
      if (!leg2.success) return leg2;
      const spans: ITravelClock[] = [
        ...(leg1.value.clock.spans ?? [leg1.value.clock]),
        ...(leg1.value.clock.seconds < leg1Window ? [{
          entry: leg1.value.clock.exit, exit: leg1.value.clock.exit,
          seconds: leg1Window - leg1.value.clock.seconds, advance: 0, lift: 0,
          period: leg1.value.clock.period, footfalls: [],
        }] : []),
        ...(leg2.value.clock.spans ?? [leg2.value.clock]),
        ...(leg2.value.clock.seconds < leg2Window ? [{
          entry: leg2.value.clock.exit, exit: leg2.value.clock.exit,
          seconds: leg2Window - leg2.value.clock.seconds, advance: 0, lift: 0,
          period: leg2.value.clock.period, footfalls: [],
        }] : []),
      ];
      const footfalls: ITravelClock["footfalls"][number][] = [];
      let cursor = 0;
      for (const span of spans) {
        for (const step of span.footfalls) {
          const { leaveFraction: _lf, timeFraction: _tf, ...baseStep } = step;
          footfalls.push({ ...baseStep, leave: cursor + step.leave, time: cursor + step.time });
        }
        cursor += span.seconds;
      }
      return {
        success: true,
        value: {
          route: { type: "travel", props: rest },
          clock: {
            ...spans[0]!,
            entry: structuredClone(entry),
            exit: leg2.value.clock.exit,
            seconds: last - first,
            spans,
            footfalls,
          },
        },
      };
    }
    return fit(part, entry, measure, last - first, resolved);
  }
  const p = part.props;
  const fixed = p.facing && p.facing !== "path" ? p.facing : undefined;
  const goal = p.path?.at(-1);
  if (p.mode !== "walk" || p.straight || p.cycles !== undefined ||
      p.speed !== undefined || p.entry === "moving" || p.stop === "moving" || p.lead || p.ground ||
      p.medium?.length || p.load || p.profile || p.entrain || (p.turn && p.turn !== "step") ||
      (fixed && fixed.type !== "yaw") || (!goal && !fixed && p.face === undefined))
    return motionFailure("motion.travel", "service", p.mode, "a level walk or stepped turn between rests",
      "The timed route needs an additional gait, terrain or facing law.");
  const arrival = p.face !== undefined ? { type: "yaw" as const, yaw: p.face } : fixed ?? "path";
  if (p.within && p.path?.length) {
    const planned = planWalkableRoute(entry.position, p.path, p.within, measure);
    if (planned.feasible) {
      const target = planned.waypoints.at(-1) ?? entry.position;
      const route: ITravelInput["part"] = { type: "travel", props: {
        target: { type: "world", transform: { position: target, rotation: Q.identity() } },
        via: planned.waypoints.slice(0, -1).map((position) =>
          ({ type: "world", transform: { position, rotation: Q.identity() } })),
        arrivalFacing: arrival, facing: goal ? fixed : undefined, start: p.start, end: p.end,
        armSwing: p.armSwing, elbows: p.elbows, stride: p.stride,
      } };
      return fit(route, entry, measure, last - first);
    }
    const expected = "an unobstructed destination within the walkable floor";
    const fix = "Move the destination clear of obstacles and floor boundaries.";
    const finding = motionFinding("motion.travel", "reach", ["props", "path"],
      [planned.requested.x, planned.requested.y, planned.requested.z], expected, planned.reason, fix);
    const motion: Motion.IPlacedError = {
      domain: "motion",
      kind: "reach",
      severity: "error",
      performer: context?.performer ?? "",
      act: context?.act ?? "navigate",
      instance: context?.instance ?? 1,
      path: "path",
      segments: [],
      sources: [],
      iterations: [],
      axis: "path",
      value: planned.requested,
      feasible: null,
      expected,
      reason: planned.reason,
      fix,
      location: { subject: context?.performer ?? "", point: planned.witness },
    };
    const prefixLength = V.distance(entry.position, planned.stop);
    if (planned.prefix.length && prefixLength > 1e-3) {
      const prefixRoute: ITravelInput["part"] = { type: "travel", props: {
        target: { type: "world", transform: { position: planned.stop, rotation: Q.identity() } },
        via: planned.prefix.slice(0, -1).map((position) =>
          ({ type: "world", transform: { position, rotation: Q.identity() } })),
        arrivalFacing: "path", facing: fixed, start: p.start, end: p.end,
        armSwing: p.armSwing, elbows: p.elbows, stride: p.stride,
      } };
      const measured = prepareTravelClock({ part: prefixRoute, entry, measure });
      if (measured.success) {
        const windowSeconds = last - first;
        const fullDistance = Math.max(prefixLength, V.distance(entry.position, planned.requested));
        const share = Math.min(1, prefixLength / fullDistance);
        const prefixSeconds = Math.min(windowSeconds, Math.max(measured.value.seconds, windowSeconds * share));
        const fitted = measured.value.seconds <= windowSeconds
          ? fit(prefixRoute, entry, measure, prefixSeconds)
          : { success: true as const, value: { route: prefixRoute, clock: measured.value } };
        if (fitted.success) {
          return {
            success: true,
            value: {
              route: fitted.value.route,
              clock: { ...fitted.value.clock, refusal: { finding, motion } },
            },
          };
        }
      }
    }
    return { success: false, value: null, errors: [finding] };
  }
  const route: ITravelInput["part"] = { type: "travel", props: {
    target: { type: "world", transform: { position: goal ?? entry.position, rotation: Q.identity() } },
    via: p.path?.slice(0, -1).map((position) => ({ type: "world", transform: { position, rotation: Q.identity() } })),
    arrivalFacing: arrival, facing: goal ? fixed : undefined, start: p.start, end: p.end,
    armSwing: p.armSwing, elbows: p.elbows, stride: p.stride,
  } };
  return fit(route, entry, measure, last - first);
}

function fit(route: ITravelInput["part"], entry: ITravelInput["entry"], measure: ITravelInput["measure"],
  seconds: number, resolved?: ITravelInput["resolved"], allowHold?: boolean): ReturnType<typeof prepareWindowTravel> {
  if (!route.props.steps && route.props.pace === undefined) {
    const timed = prepareTravelClock({ part: route, entry, measure, seconds, ...(resolved ? { resolved } : {}) });
    if (timed.success) return { success: true, value: { route, clock: timed.value } };
    if (!allowHold) return timed;
  }
  const planned = prepareTravelClock({ part: route, entry, measure, ...(resolved ? { resolved } : {}) });
  if (!planned.success) return planned;
  if (allowHold && planned.value.seconds <= seconds) return { success: true, value: { route, clock: planned.value } };
  const scaled = scaleTravelClock(planned.value, seconds, route.props.pace === undefined);
  return scaled.success ? { success: true, value: { route, clock: scaled.value } } : scaled;
}
