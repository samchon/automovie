import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanKeys } from "../../internal/prepared-tracks/placeHumanKeys";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { requireHumanKeyCurve } from "../../internal/prepared-tracks/requireHumanKeyCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import type { prepareHumanFall } from "./prepareHumanFall";

/** Place the fall and its airborne shape keys on the action clock. */
export function prepareHumanFallPart<Instant extends string>(
  stature: number,
  props: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
  clock: IAutoMovieMotionInterval,
  entry: IAutoMovieMotionHumanPosture,
  path: prepareHumanFall.IHumanFallPath,
): IAutoMovieMotionHumanPreparedPart {
  const { phases }: IAutoMovieMotionHumanFlight.IFallWindow<Instant> = props;
  const { start, end }: IAutoMovieMotionInterval = clock;
  const inflated: number | undefined = path.inflated === undefined
    ? undefined
    : start + path.inflated;
  const open: number | undefined = props.open === undefined
    ? undefined
    : phases.time(props.open);
  if (inflated !== undefined || open !== undefined)
    matchInstant(
      "open",
      open,
      inflated === undefined ? undefined : start + path.measure.open,
    );
  matchInstant("end", end, start + path.measure.land);

  let previous: number = -Infinity;
  const shapes: IShape[] = (props.keys ?? []).map((key, index: number): IShape => {
    const time: number = phases.time(key.time);
    if (time < start || time > end || time <= previous)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${index}].time`,
        value: time,
        reason: "posture keys must increase strictly inside the fall window, including its endpoints",
        fix: "place the keys in order from exit to touchdown",
      });
    previous = time;
    const { lift, yaw, pitch, roll, joints } = key.posture;
    return {
      time,
      type: key.stop === true ? "stop" : "pass",
      lift: lift * stature,
      heading: humanPostureHeading({ yaw: entry.yaw + yaw, pitch, roll }),
      joints: { ...entry.joints, ...joints },
    };
  });
  if (shapes[0]?.time !== start)
    shapes.unshift({ time: start, type: "stop", lift: 0, heading: humanPostureHeading(entry), joints: entry.joints });

  const lift: AutoMovieEngineMotionKeyCurve.IPrepared | undefined =
    shapes.some((shape: IShape): boolean => shape.lift !== 0)
      ? requireHumanKeyCurve(
          AutoMovieEngineMotionKeyCurve.prepare(
            shapes.map(
              ({ time, type, lift }: IShape): AutoMovieEngineMotionKeyCurve.IKey => ({
                time,
                type,
                value: lift,
              }),
            ),
          ),
        )
      : undefined;
  const times: number[] = [...new Set([
    ...shapes.map(({ time }: IShape): number => time),
    ...(open === undefined ? [] : [open]),
    end,
  ])];
  if (inflated !== undefined && !times.some((time: number): boolean => sameInstant(time, inflated)))
    times.push(inflated);
  times.sort((a: number, b: number): number => a - b);
  const position: IAutoMovieMotionHumanPreparedCurve = preparePosition(
    path,
    start,
    end,
    times,
    lift,
  );
  const bones: Set<AutoMovieHumanoidBone> = new Set();
  for (const { joints } of shapes)
    for (const bone of Object.keys(joints) as AutoMovieHumanoidBone[]) bones.add(bone);
  return prepareHumanPart({
    tracks: [
      {
        type: "root",
        start,
        end,
        position,
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: shapes.map(({ time, type, heading }: IShape): AutoMovieEngineMotionKeyCurve.IRotationKey => ({ time, type, value: heading })),
        }),
      },
      ...[...bones].map((bone: AutoMovieHumanoidBone) =>
        prepareHumanJointTrack({
          bone,
          start,
          end,
          blend: "replace",
          angles: shapes.map(({ time, type, joints }: IShape): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const [x, y, z] = joints[bone] ?? [0, 0, 0];
            return { time, type, value: { x, y, z } };
          }),
        }),
      ),
    ],
    events: [
      ...(open === undefined || inflated === undefined ? [] : [
        { name: "opened", time: open },
        { name: "inflated", time: inflated },
      ]),
      { name: "touchdown", time: end },
    ],
    ends: { kind: "airborne" },
    flights: 1,
  });
}

interface IShape {
  time: number;
  type: "stop" | "pass";
  lift: number;
  heading: IAutoMovieQuaternion;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

/** Admit a named second within the rounding of the phase-clock arithmetic. */
function matchInstant(axis: string, actual: number | undefined, expected: number | undefined): void {
  if (actual !== undefined && expected !== undefined && sameInstant(actual, expected)) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: actual,
    feasible: expected === undefined
      ? null
      : { kind: "range", minimum: expected, maximum: expected, unit: "s" },
    reason: expected === undefined
      ? `the fall has no canopy, but ${axis} is set`
      : `${axis} must be the measured second ${expected} on the action clock`,
    fix: expected === undefined
      ? "omit open without a canopy"
      : "add the second from measureFall to the exit second",
  });
}

/** Compare the seconds produced by addition in different phase orders. */
function sameInstant(a: number, b: number): boolean {
  return Math.abs(a - b) <= 16 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
}

/** Fit cubic Hermite position spans to the physical path and the keyed lift. */
function preparePosition(
  path: prepareHumanFall.IHumanFallPath,
  start: number,
  end: number,
  required: readonly number[],
  lift: AutoMovieEngineMotionKeyCurve.IPrepared | undefined,
): IAutoMovieMotionHumanPreparedCurve {
  const states: Map<number, ReturnType<prepareHumanFall.IHumanFallPath["at"]>> = new Map();
  let coefficients: number[] = [];
  const lifts: Map<number, ILift> = new Map();
  const times: readonly number[] = placeHumanKeys({
    times: required,
    error: (keys: readonly number[]): ((t: number) => number) => {
      coefficients = [];
      for (let i: number = 0; i + 1 < keys.length; ++i) {
        const a: number = keys[i]!;
        const b: number = keys[i + 1]!;
        const sa: ReturnType<prepareHumanFall.IHumanFallPath["at"]> = state(a);
        const sb: ReturnType<prepareHumanFall.IHumanFallPath["at"]> = state(b);
        const h: number = b - a;
        const la: ILift = liftAt(a);
        const lb: ILift = liftAt(b);
        for (const axis of AXES) {
          const u: number = sa.position[axis] + (axis === "y" ? la.value : 0);
          const v: number = sb.position[axis] + (axis === "y" ? lb.value : 0);
          const ru: number = sa.velocity[axis] + (axis === "y" ? la.outgoing : 0);
          const rv: number = sb.velocity[axis] + (axis === "y" ? lb.incoming : 0);
          const slope: number = (v - u) / h;
          // Power-basis form of the glTF CUBICSPLINE Hermite segment in seconds.
          coefficients.push(u, ru, (3 * slope - 2 * ru - rv) / h, (ru + rv - 2 * slope) / (h * h));
        }
      }
      const segmentAt: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(keys.length, (i: number): number => keys[i]!, "next");
      return (t: number): number => {
        const segment: number = segmentAt(t);
        const dt: number = t - keys[segment]!;
        const index: number = segment * 12;
        const want: IAutoMovieVector3 = state(t).position;
        const dy: number = evaluate(index + 4, dt) - (want.y + (lift?.at(t) ?? 0));
        return Math.hypot(evaluate(index, dt) - want.x, dy, evaluate(index + 8, dt) - want.z) / AutoMovieEngineFilmTolerance.REFINEMENT;
      };
    },
  });
  return { times, width: 3, degree: 3, coefficients };

  function state(time: number): ReturnType<prepareHumanFall.IHumanFallPath["at"]> {
    const prior: ReturnType<prepareHumanFall.IHumanFallPath["at"]> | undefined = states.get(
      time,
    );
    if (prior !== undefined) return prior;
    const read: ReturnType<prepareHumanFall.IHumanFallPath["at"]> = path.at(
      time === end ? path.measure.land : time - start,
    );
    states.set(time, read);
    return read;
  }

  function liftAt(time: number): ILift {
    if (lift === undefined) return ZERO_LIFT;
    const prior: ILift | undefined = lifts.get(time);
    if (prior !== undefined) return prior;
    const sample: AutoMovieEngineMotionKeyCurve.ISample<number, number> = lift.sample(
      time,
    );
    const read: ILift = {
      value: sample.value,
      outgoing: sample.rate,
      incoming: lift.rateBefore(time),
    };
    lifts.set(time, read);
    return read;
  }

  function evaluate(i: number, dt: number): number {
    return coefficients[i]! + dt * (coefficients[i + 1]! + dt * (coefficients[i + 2]! + dt * coefficients[i + 3]!));
  }
}

interface ILift {
  value: number;
  incoming: number;
  outgoing: number;
}

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
const ZERO_LIFT: ILift = { value: 0, incoming: 0, outgoing: 0 };
