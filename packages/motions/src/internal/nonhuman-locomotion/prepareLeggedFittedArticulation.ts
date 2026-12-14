import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
  type IAutoMovieEngineKernelError,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { placeHumanFittedKeys } from "../prepared-tracks/placeHumanFittedKeys";
import type { LeggedArticulationGuide } from "./leggedArticulation-operations/LeggedArticulationGuide";
import { prepareLeggedArticulation } from "./leggedArticulation-operations/prepareLeggedArticulation";
import type { ILeggedFittedArticulationGoal } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationGoal";
import type { ILeggedFittedArticulationKey } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationKey";
import type { ILeggedFittedArticulationPrefix } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationPrefix";
import type { ILeggedFittedArticulationProps } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationProps";
import { readLeggedAttitudeDegrees } from "./leggedFittedArticulation-operations/readLeggedAttitudeDegrees";

/**
 * Fit a limb's joint track against its displayed sole's path.
 *
 * The contact keys keep their stance-side rates as the joint track gains
 * refinement keys. TOWR starts at the contact phase nodes (d6c6787,
 * towr/src/nodes_variables_phase_based.cc, BSD-3-Clause).
 */
export function prepareLeggedFittedArticulation(
  props: ILeggedFittedArticulationProps,
): IAutoMovieResult<
  LeggedArticulationGuide,
  IAutoMovieMotionError,
  ILeggedFittedArticulationPrefix | null
> {
  const { RIGID, SITE_ATTITUDE } = AutoMovieEngineFilmTolerance;
  const misses: Map<number, IAutoMovieMotionError> = new Map();
  // Segment keys whose Hermite polynomial and adjacent tangents were identical
  // and passed all interior probes in an earlier round of this same fit.
  const passedSegments: Set<string> = new Set();
  // Placement evaluates the retained keys again when it admits a prefix.
  let guide!: LeggedArticulationGuide;
  const placed = placeHumanFittedKeys<ILeggedFittedArticulationKey>({
    type: "checked",
    times: props.times,
    fitResult(time: number): IAutoMovieResult<ILeggedFittedArticulationKey, IAutoMovieMotionError, null> {
      let rotations: readonly IAutoMovieQuaternion[];
      let frame: IAutoMovieRigidTransform;
      let goal: ILeggedFittedArticulationGoal;
      try {
        rotations = props.fit(time);
        frame = props.sample(time, rotations);
        goal = props.goal(time);
      } catch (error) {
        const observed: IAutoMovieMotionError = observeFailure(error, time);
        return { success: false, value: null, errors: [observed] };
      }
      const miss: number = AutoMovieEngineVector3.distance(frame.position, goal.target);
      if (miss > RIGID)
        return { success: false, value: null, errors: [finding(
          "position", time, miss, RIGID,
          `The foot misses its goal by ${miss} m at ${time} s, outside ${RIGID} m.`, frame,
        )] };
      const attitude: number = readLeggedAttitudeDegrees(frame.rotation, goal.rotation);
      if (goal.planted === true && attitude > SITE_ATTITUDE)
        return { success: false, value: null, errors: [finding(
          "attitude", time, attitude, SITE_ATTITUDE,
          `The planted foot misses its attitude by ${attitude} degrees at ${time} s, outside ${SITE_ATTITUDE} degrees.`, frame,
        )] };
      return {
        success: true,
        value: { time, rate: props.rates.get(time) ?? "both", rotations, flat: attitude <= SITE_ATTITUDE },
      };
    },
    error(
      keys: readonly ILeggedFittedArticulationKey[],
      times: readonly number[],
    ): (t: number) => number {
      const current: LeggedArticulationGuide = prepareLeggedArticulation(keys);
      guide = current;
      const last: number = times.length - 1;
      const segmentSignature = (index: number): string => {
        const left: ILeggedFittedArticulationKey = keys[index - 1]!;
        const right: ILeggedFittedArticulationKey = keys[index]!;
        const prev: number = index - 1 > 0 && left.rate === "both" ? times[index - 2]! : NaN;
        const next: number = index < last && right.rate === "both" ? times[index + 1]! : NaN;
        return `${prev}|${left.time}|${right.time}|${next}`;
      };
      const segmentClean: Uint8Array = new Uint8Array(times.length);
      const segmentProbes: Uint8Array = new Uint8Array(times.length);
      const segmentFailed: Uint8Array = new Uint8Array(times.length);
      for (let i: number = 1; i < times.length; ++i)
        if (passedSegments.has(segmentSignature(i))) segmentClean[i] = 1;
      let worst: number = 1;
      const firstAfter: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        times.length, (index: number): number => times[index]!,
      );
      return (t: number): number => {
        const next: number = firstAfter(t);
        if (segmentClean[next] === 1) return 0;
        let goal: ILeggedFittedArticulationGoal;
        let frame: IAutoMovieRigidTransform;
        try {
          goal = props.goal(t);
          frame = props.sample(t, current(t));
        } catch (error) {
          const observed: IAutoMovieMotionError = observeFailure(error, t);
          if (worst < Infinity) misses.set(t, observed);
          worst = Infinity;
          segmentFailed[next] = 1;
          return Infinity;
        }
        const position: number = AutoMovieEngineVector3.distance(frame.position, goal.target);
        const attitude: number = readLeggedAttitudeDegrees(frame.rotation, goal.rotation);
        const positionError: number = position / RIGID;
        const attitudeError: number = goal.planted === true || (keys[next - 1]!.flat && keys[next]!.flat)
          ? attitude / SITE_ATTITUDE
          : 0;
        const error: number = Math.max(positionError, attitudeError);
        if (error > 1) {
          segmentFailed[next] = 1;
        } else {
          const seen: number = segmentProbes[next]! + 1;
          segmentProbes[next] = seen;
          if (seen === 3 && segmentFailed[next] === 0)
            passedSegments.add(segmentSignature(next));
        }
        if (error > worst) {
          const turn: boolean = attitudeError > positionError;
          misses.set(t, finding(
            turn ? "attitude" : "position", t, turn ? attitude : position,
            turn ? SITE_ATTITUDE : RIGID,
            `The displayed sole differs by ${position} m and ${attitude} degrees at ${t} s.`, frame,
          ));
          worst = error;
        }
        return error;
      };
    },
  });
  if (placed.success) return { ...placed, value: guide };
  const admitted: ILeggedFittedArticulationPrefix | null = placed.value === null
    ? null
    : { end: placed.value.times[placed.value.times.length - 1]!, read: guide };
  return {
    ...placed,
    value: admitted,
    errors: placed.errors.map((error): IAutoMovieMotionError => {
      if (error.axis !== "to" || typeof error.value !== "number") return error;
      const measured: IAutoMovieMotionError | undefined = misses.get(
        error.value,
      );
      return measured === undefined
        ? error
        : {
            ...measured,
            reason: `${measured.reason} ${error.reason}`,
          };
    }),
  };
}

function observeFailure(error: unknown, time: number): IAutoMovieMotionError {
  if (error instanceof RangeError)
    return finding("fit", time, time, null, error.message);
  if (isHumanMotionAbort(error) && !error.structural)
    return toHumanMotionError(error, error.location?.filmTime ?? time, error.location?.point);
  throw error;
}

function finding(
  cause: "fit" | "position" | "attitude",
  time: number,
  value: number,
  maximum: number | null,
  reason: string,
  frame?: IAutoMovieRigidTransform,
): IAutoMovieMotionError {
  const axis: string = `sole.${cause}`;
  const unit: string = cause === "attitude" ? "deg" : "m";
  const source: IAutoMovieEngineKernelError = {
    domain: "constraint",
    kind: cause === "fit" ? "rom" : "physics",
    severity: "error",
    cause,
    axis,
    path: `$input.${axis}`,
    value,
    feasible: maximum === null
      ? null
      : { kind: "range", minimum: 0, maximum, unit },
    expected: maximum === null
      ? "a fitted sole frame"
      : `at most ${maximum} ${unit}`,
    reason,
    fix: "Give a reachable foot path and compatible joint limits.",
    location: {
      filmTime: time,
      ...(frame === undefined ? {} : { point: frame.position }),
    },
  };
  return toHumanMotionError(
    { ...source, kind: "reach", source },
    time,
    frame?.position,
  );
}
