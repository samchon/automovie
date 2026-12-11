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

import { placeHumanFittedKeys } from "../prepared-tracks/placeHumanFittedKeys";
import { type LeggedArticulationGuide } from "./leggedArticulation-operations/LeggedArticulationGuide";
import { prepareLeggedArticulation } from "./leggedArticulation-operations/prepareLeggedArticulation";
import type { ILeggedFittedArticulationGoal } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationGoal";
import type { ILeggedFittedArticulationKey } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationKey";
import type { ILeggedFittedArticulationProps } from "./leggedFittedArticulation-operations/ILeggedFittedArticulationProps";
import { readLeggedAttitudeDegrees } from "./leggedFittedArticulation-operations/readLeggedAttitudeDegrees";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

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
  IAutoMovieEngineKernelError | IAutoMovieMotionError,
  { end: number; read: LeggedArticulationGuide } | null
> {
  const { RIGID, SITE_ATTITUDE } = AutoMovieEngineFilmTolerance;
  // The guide of the keys the placement last measured, which are the keys it
  // returns: each placement round builds it once for its error.
  let guide!: LeggedArticulationGuide;
  const start: number = props.times[0]!;
  let observedAt: number = start;
  let prefix: { end: number; guide: LeggedArticulationGuide } | null = null;
  let rejected: IAutoMovieEngineKernelError | undefined;
  let worst: { notice: IAutoMovieEngineKernelError; error: number } | undefined;
  try {
    placeHumanFittedKeys<ILeggedFittedArticulationKey>({
      times: props.times,
      fit(time: number): ILeggedFittedArticulationKey {
        observedAt = time;
        let rotations: readonly IAutoMovieQuaternion[];
        let frame: IAutoMovieRigidTransform;
        let goal: ILeggedFittedArticulationGoal;
        try {
          rotations = props.fit(time);
          frame = props.sample(time, rotations);
          goal = props.goal(time);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          rejected = finding("fit", time, time, null, error.message);
          throw rejected;
        }
        const miss: number = AutoMovieEngineVector3.distance(
          frame.position,
          goal.target,
        );
        if (miss > RIGID) {
          rejected = finding(
            "position", time, miss, RIGID,
            `The foot misses its goal by ${miss} m at ${time} s, outside ${RIGID} m.`, frame,
          );
          throw rejected;
        }
        const attitude: number = readLeggedAttitudeDegrees(frame.rotation, goal.rotation);
        if (goal.planted === true && attitude > SITE_ATTITUDE) {
          rejected = finding(
            "attitude", time, attitude, SITE_ATTITUDE,
            `The planted foot misses its attitude by ${attitude} degrees at ${time} s, outside ${SITE_ATTITUDE} degrees.`, frame,
          );
          throw rejected;
        }
        return {
          time,
          rate: props.rates.get(time) ?? "both",
          rotations,
          flat: attitude <= SITE_ATTITUDE,
        };
      },
      error(
        keys: readonly ILeggedFittedArticulationKey[],
        times: readonly number[],
      ): (t: number) => number {
        const current = prepareLeggedArticulation(keys);
        guide = current;
        worst = undefined;
        prefix = null;
        let blocked: boolean = false;
        const firstAfter: (t: number) => number =
          AutoMovieEngineKeyframeSearch.prepareFirstAfter(
            times.length,
            (index: number): number => times[index]!,
          );
        return (t: number): number => {
          observedAt = t;
          const next: number = firstAfter(t);
          if (!blocked) {
            const end: number = times[next - 1]!;
            if (end > (prefix?.end ?? start)) prefix = { end, guide: current };
          }
          let goal: ILeggedFittedArticulationGoal;
          let frame: IAutoMovieRigidTransform;
          try {
            goal = props.goal(t);
            frame = props.sample(t, current(t));
          } catch (error) {
            if (error instanceof RangeError) {
              blocked = true;
              if (worst?.error !== Infinity)
                worst = { notice: finding("fit", t, t, null, error.message), error: Infinity };
              return Infinity;
            }
            throw error;
          }
          const position: number = AutoMovieEngineVector3.distance(frame.position, goal.target);
          const attitude: number = readLeggedAttitudeDegrees(frame.rotation, goal.rotation);
          const positionError: number = position / RIGID;
          const attitudeError: number = goal.planted === true || (keys[next - 1]!.flat && keys[next]!.flat)
            ? attitude / SITE_ATTITUDE
            : 0;
          const error: number = Math.max(positionError, attitudeError);
          if (error > 1) blocked = true;
          if (error > (worst?.error ?? 1)) {
            const turn: boolean = attitudeError > positionError;
            const notice = finding(
              turn ? "attitude" : "position", t, turn ? attitude : position,
              turn ? SITE_ATTITUDE : RIGID,
              `The displayed sole differs by ${position} m and ${attitude} degrees at ${t} s.`,
              frame,
            );
            worst = { notice, error };
          }
          return error;
        };
      },
    });
    return { success: true, value: guide };
  } catch (error) {
    if (rejected !== undefined && error === rejected)
      return refuse(rejected);
    if (isHumanMotionAbort(error) && !error.structural) {
      const miss = worst?.notice;
      if (miss !== undefined && error.value === miss.location?.filmTime)
        return refuse({ ...miss, reason: `${miss.reason} ${error.reason}` });
      return refuse(toHumanMotionError(error, error.location?.filmTime ?? observedAt));
    }
    throw error;
  }

  function refuse(failure: IAutoMovieEngineKernelError | IAutoMovieMotionError): IAutoMovieResult.IFailure<
    { end: number; read: LeggedArticulationGuide } | null,
    IAutoMovieEngineKernelError | IAutoMovieMotionError
  > {
    const admitted = prefix;
    return {
      success: false,
      value: admitted === null ? null : {
        end: admitted.end,
        read: (time) => admitted.guide(Math.min(time, admitted.end)),
      },
      errors: [failure],
    };
  }

  function finding(
    cause: "fit" | "position" | "attitude",
    time: number,
    value: number,
    maximum: number | null,
    reason: string,
    frame?: IAutoMovieRigidTransform,
  ): IAutoMovieEngineKernelError {
    const axis: string = `sole.${cause}`;
    const unit: string = cause === "attitude" ? "deg" : "m";
    return {
      domain: "constraint",
      kind: "spatial",
      severity: "error",
      cause,
      axis,
      path: `$input.${axis}`,
      value,
      feasible: maximum === null ? null : { kind: "range", minimum: 0, maximum, unit },
      expected: maximum === null ? "a fitted sole frame" : `at most ${maximum} ${unit}`,
      reason,
      fix: "Give a reachable foot path and compatible joint limits.",
      location: { filmTime: time, ...(frame === undefined ? {} : { point: frame.position }) },
    };
  }
}
