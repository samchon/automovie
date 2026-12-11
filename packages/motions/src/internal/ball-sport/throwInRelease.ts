import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ballistic } from "../custody/ballistic";
import {
  launches as throwObjectLaunchLaunches,
} from "../throwing/throw-object-launch/launches";
import {
  prepareAimed as throwObjectLaunchPrepareAimed,
} from "../throwing/throw-object-launch/prepareAimed";
import type {
  IThrowInReleaseResult,
} from "./throw-in-release/IThrowInReleaseResult";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Prepare the soccer throw-in's held ball release: through `at` the authored
 * `flightDuration` after the release, or along the line rising at `degrees`
 * when no time is given.
 */
export function throwInRelease(
  params: IAutoMovieMotionHumanBallSport.IParams,
  clock: IAutoMovieMotionClock,
  point: IAutoMovieVector3,
  degrees: number,
): IThrowInReleaseResult | undefined {
  const { prop, at, flightDuration }: IAutoMovieMotionHumanBallSport.IParams =
    params;
  if (prop === undefined) return undefined;
  if (at === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "at",
      value: null,
      feasible: { kind: "alternatives", values: [] },
      reason: `a throw-in of ${prop} needs the point its path passes through`,
      fix: "give `at`, or leave out `prop` for an implied ball",
    });
  const velocity: IAutoMovieVector3 | undefined =
    flightDuration === undefined
      ? throwObjectLaunchPrepareAimed(degrees)(point, at)
      : ballistic(
          point,
          at,
          HumanMotionBound.above(
            "flightDuration",
            flightDuration,
            0,
            "s",
          ),
        );
  if (velocity === undefined)
    throw createHumanMotionAbort({
      kind: "reach",
      axis: "at",
      value: at,
      reason: `a throw-in rising at ${degrees} degrees cannot reach a point above that line or straight above the release`,
      fix: "aim at a point farther ahead or lower",
    });
  const time: number = clock.time("stroke");
  const ratio: number = time / clock.end;
  return {
    contacts: (["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Hand`,
        kind: "grip",
        start: 0,
        end: ratio,
        support: { kind: "prop", subject: prop },
      }),
    ),
    launches: throwObjectLaunchLaunches(prop, undefined, {
      point,
      velocity,
      time: time,
      target: at,
    }),
  };
}
