import {
  AutoMovieCoreMotionPath,
  AutoMovieCoreMotionTraffic,
} from "@automovie/core";
import type {
  IAutoMovieMotionMoved,
  IAutoMovieMotionSpacingDriven,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { bindCoursePlan } from "../course/bindCoursePlan";
import { locateMovementFindings } from "../locateMovementFindings";
import { moveGroupMember } from "./moveGroupMember";

/**
 * Drive a street's traffic: `AutoMovieCoreMotionTraffic.prepare`, the
 * intelligent driver model for following and MOBIL for lane changes (Treiber
 * 2000, Kesting 2007, stepped as Eclipse SUMO), the law `aae68a6b2c`
 * `AutoMovieMotionTraffic.street` called. Each lane's centreline is its
 * trajectory's route (`AutoMovieCoreMotionPath.fromPlan`), and a signal shows
 * each light from its second until the next one's, its first before then.
 *
 * @param spacing The lanes, vehicles, signals and crossings over the window.
 * @returns One body per vehicle in the vehicles' order, its driver's events as
 *   cues, or the findings.
 */
export function prepareDrivenGroup(
  spacing: IAutoMovieMotionSpacingDriven,
): MovementResult<IAutoMovieMotionMoved> {
  const { lanes, signals, ...street } = spacing;
  const planned: ReturnType<typeof AutoMovieCoreMotionTraffic.prepare> =
    locateMovementFindings(
      AutoMovieCoreMotionTraffic.prepare({
        ...street,
        lanes: lanes.map(({ trajectory, ...lane }) => ({
          ...lane,
          path: AutoMovieCoreMotionPath.fromPlan(trajectory),
        })),
        ...(signals === undefined
          ? {}
          : {
              signals: signals.map(({ lane, distance, lights }) => ({
                lane,
                distance,
                light: (t: number) => {
                  let shown: IAutoMovieMotionSpacingDriven.ILight = lights[0]!;
                  for (const light of lights)
                    if (light.time <= t) shown = light;
                    else break;
                  return shown.color;
                },
              })),
            }),
      }),
      "$input.spacing",
    );
  if (!planned.success) return { ...planned, value: null };
  const bodies: IAutoMovieMotionMoved.IBody[] = [];
  for (const drive of planned.value) {
    const bound: MovementResult<IMovementRoot> = bindCoursePlan(
      { success: true, value: drive },
      { subject: drive.id },
    );
    if (!bound.success) return { ...bound, value: null };
    const body: IAutoMovieMotionMoved.IBody = moveGroupMember(bound.value);
    bodies.push({
      ...body,
      instants: [
        ...body.instants,
        ...drive.events.map(({ time, type }) => ({ name: type, time })),
      ].sort((a, b) => a.time - b.time),
    });
  }
  return { success: true, value: { bodies } };
}
