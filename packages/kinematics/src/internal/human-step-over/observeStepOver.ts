import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { humanSignature } from "../audit/humanSignature";
import { motionFailure } from "../motion/motionFailure";
import { rigsOf, type IRig } from "../performance/retainedRigs";
import type { IStepClock } from "./IStepClock";
import { stepWindows } from "./stepWindows";

export function observeStepOver(
  reader: Reader,
  subject: string,
  action: Reader.IAction,
  clock: IStepClock,
  rate: IAutoMovieProductionFrameRate,
): IAutoMovieResult<Motion.IStepOver, IAutoMovieCompilerFinding, null> {
  const windows: ReturnType<typeof stepWindows> = stepWindows(clock, action);
  const owner: string = "motion.stepOver";
  if (!windows || action.performer !== subject ||
      !(Math.max(action.interval.start, reader.interval.start) <= windows.lead.leave &&
        windows.trail.touch <= Math.min(action.interval.end, reader.interval.end)))
    return motionFailure(owner, "reference", action.action, "both complete crossing swings",
      "The retained interval does not include both toe-offs and landings.", ["action"]);
  const { numerator, denominator } = rate;
  const invalid = () => motionFailure(
    owner,
    "range",
    subject,
    "distinct representable sample instants",
    "The requested rate cannot resolve the two swing grids.",
    ["rate"],
  );
  if (![numerator, denominator].every((n) => Number.isSafeInteger(n) && n > 0))
    return invalid();
  function count({ leave, touch }: Window): number {
    return Math.ceil((touch - leave) * numerator / denominator);
  }
  const first: number = count(windows.lead);
  const second: number = count(windows.trail);
  if (!(first > 0 &&
    second > 0 &&
    Number.isSafeInteger(first + second + 2)))
    return invalid();
  const rig: IRig | undefined = rigsOf(reader)?.get(subject);
  const heading: Vector = Q.rotateVector(clock.entry.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  let previous: Reader.ISample | undefined;

  function observe({ side, leave, touch }: Window, steps: number):
    IAutoMovieResult<Motion.IStepSwing, IAutoMovieCompilerFinding, null> {
    const minima: (Motion.IPeak | null)[] = [null, null, null];
    const landing: Motion.IStepSocket[] = [];
    let landingHeight: number = Infinity;
    let last: number = -Infinity;
    for (let i = 0; i <= steps; ++i) {
      const filmSecond: number = i === steps
        ? touch
        : leave + (touch - leave) * (i / steps);
      if (!(last < filmSecond &&
        (i === steps ||
        filmSecond < touch)))
        return invalid();
      last = filmSecond;
      // Coincident lead contact and trail toe-off share a displayed pose.
      if (previous?.filmSecond !== filmSecond) {
        const sample: ReturnType<Reader["read"]> = reader.read({ filmSecond });
        if (!sample.success) return sample;
        previous = sample.value;
      }
      const actor: Reader.ISubject | undefined = previous.performers.find(
        (p) => p.id === subject,
      );
      const points: Vector[] | null | undefined = actor && humanSignature(actor, rig)
        .sockets(side === "left" ? "Left" : "Right");
      if (!points) return motionFailure(owner, "reference", side, "the displayed heel, ball and toe",
        "Missing sole observations at " + filmSecond + " seconds.", ["subject"]);
      for (const [j, point] of points.entries()) {
        const delta: Vector = V.subtract(point, clock.entry.position);
        const station: number = V.dot(delta, heading);
        const value: number = delta.y - clock.height;
        const beyond: number = station - clock.far;
        if (
          !(Math.abs(value) <= Number.MAX_VALUE &&
          Math.abs(beyond) <= Number.MAX_VALUE)
        )
          return motionFailure(owner, "range", side, "representable sole offsets",
            "Cannot measure the displayed sole at " + filmSecond + " seconds.");
        const minimum: Motion.IPeak | null | undefined = minima[j];
        if (
          station >= clock.near &&
          station <= clock.far &&
          (!minimum ||
          value < minimum.value)
        )
          minima[j] = { value, filmSecond };
        if (i === steps) {
          landingHeight =
            Math.min(landingHeight, point.y - clock.exit.position.y);
          landing.push({ clearance: minima[j] ?? null, beyond });
        }
      }
    }
    return {
      success: true,
      value: {
        side,
        required: clock.clearance,
        heel: landing[0]!,
        ball: landing[1]!,
        toe: landing[2]!,
        landingHeight,
      },
    };
  }
  const lead: ReturnType<typeof observe> = observe(windows.lead, first);
  if (!lead.success) return lead;
  const trail: ReturnType<typeof observe> = observe(windows.trail, second);
  if (!trail.success) return trail;
  return { success: true, value: { lead: lead.value, trail: trail.value } };
}

type Window = NonNullable<ReturnType<typeof stepWindows>>["lead"];
