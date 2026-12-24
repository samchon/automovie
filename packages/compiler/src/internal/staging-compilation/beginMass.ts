import type {
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsMassMovement } from "@automovie/kinematics";

import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import type { ITimed } from "./ITimed";
import { WORLD } from "./WORLD";
import { massDuring } from "./massDuring";
import { massOver } from "./massOver";
import { placeStarts } from "./placeStarts";
import { readMass } from "./readMass";
import { readPose } from "./readPose";
import { relativeMotion } from "./relativeMotion";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell how the common mass of a group moves when its movement sets in.
 *
 * It goes on from what was there before, also with its acceleration where that was found, so
 * the load on the contacts does not jump. At the first second of a body it moves as the start
 * of that body says. The first way knows nothing of either, so its speed never counts.
 *
 * @param masses The movements of masses that were found before.
 */
export function beginMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  masses: readonly IAutoMovieResolvedMass[],
  { body, isLed, phases }: IMassGroup,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IState> {
  const { passes, staging, schedule } = timed;
  const { bodies, interval } = phases[0]!;
  const { start } = interval;
  const isFirst: boolean = start ===
    schedule.seconds[staging.bodies[body]!.from]!;
  if (!isFirst || !isLed) {
    const state: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, bodies)(
      start,
      isFirst ? "right" : "left",
    );
    if (!state.success) return state;
    const { centre, velocity, turning } = state.value;
    const before: IAutoMovieResolvedMass | null = isLed
      ? massDuring(masses, body, start, "left")
      : null;
    return {
      success: true,
      value: {
        centre,
        velocity,
        turning,
        acceleration: before && readMass(before, before.centre, start).change,
      },
    };
  }

  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging,
  });
  if (!starts.success) return starts;
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: [body],
    second: start,
    side: "right",
  });
  if (!pose.success) return pose;
  const { root, values }: IAutoMovieResolvedPose.IBody = pose.value.bodies[0]!;
  const stated: IAutoMovieResolvedPose.IBody | undefined = starts.value.bodies.find(
    (one) => one.body === body,
  );
  // What it carries goes along, so its speed is written as curves that the others are read from.
  const { place, attitude } = relativeMotion(WORLD, {
    at: root,
    velocity: stated?.velocity ?? { linear: ZERO, angular: ZERO },
  });
  const moving = (
    kind: IAutoMovieStagedCurve["kind"],
    from: ArrayLike<number>,
    rates: ArrayLike<number>,
  ): IAutoMovieStagedCurve => ({
    kind,
    width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4,
    times: Float64Array.of(start, start + 1),
    coefficients: Float64Array.from(
      Array.from(from).flatMap((value, component) => [
        value,
        rates[component]!,
        0,
        0,
      ]),
    ),
  });
  const entry: IAutoMovieResolvedPieces = {
    body,
    interval: { start, end: start + 1 },
    holder: -1,
    place: moving("place", place.values, place.rates),
    attitude: moving("attitude", attitude.values, attitude.rates),
    coordinates: Array.from(values, (value, coordinate) =>
      moving("scalar", [value], [stated?.rates?.[coordinate] ?? 0]),
    ),
    still: values,
  };
  const state: IAutoMovieStagingResult<IMassState> = massOver(
    timed,
    [...pieces.filter((one) => one.body !== body), entry],
    bodies,
  )(start, "right");
  if (!state.success) return state;
  const { centre, velocity, turning } = state.value;
  return {
    success: true,
    value: { centre, velocity, turning, acceleration: null },
  };
}
