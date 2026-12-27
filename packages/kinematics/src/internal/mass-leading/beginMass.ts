import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { departureOf } from "../flight-timing/departureOf";
import { WORLD } from "../frame-moving/WORLD";
import { placeStarts } from "../frame-moving/placeStarts";
import { readPose } from "../frame-moving/readPose";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massOver } from "./massOver";
import { prepareMassReaders } from "./prepareMassReaders";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Tell how the common mass of a group moves when its movement sets in.
 *
 * It goes on from what was there before. At the first second of a body it moves as the start of
 * that body says. The first way knows nothing of either, so its speed never counts.
 *
 * When a body is released into a free flight without a strike push at its start and a declared
 * departure speed or flight goal behind it determines its launch velocity, that ballistic
 * departure velocity is used.
 */
export function beginMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, isLed, phases }: IMassGroup,
  options?: {
    readonly isHeldAtStart?: boolean;
    readonly hasStartPush?: boolean;
  },
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IState> {
  const { passes, staging, schedule } = timed;
  const firstPhase = phases[0]!;
  const { bodies, interval, contacts, burdens } = firstPhase;
  const { start } = interval;
  const isFirst: boolean = start ===
    schedule.seconds[staging.bodies[body]!.from]!;
  if (!isFirst || !isLed) {
    const state: IAutoMovieStagingResult<IMassState> = massOver(timed, pieces, bodies, massOf)(
      start,
      isFirst ? "right" : "left",
    );
    if (!state.success) return state;
    const { centre, velocity } = state.value;
    if (
      isLed &&
      !isFirst &&
      bodies.length === 1 &&
      contacts.length === 0 &&
      burdens.length === 0 &&
      options?.isHeldAtStart !== true &&
      options?.hasStartPush !== true
    ) {
      const releaseStatement: number = staging.statements.findIndex((one) => {
        const { statement, to, from, frames } = one;
        if (statement.type === "relation" && schedule.seconds[to] === start)
          return frames
            .slice(0, 2)
            .some((f) => f.type === "fixed" && f.body === body);
        if (
          statement.type === "goal" &&
          statement.aim.type === "frame" &&
          statement.aim.velocity !== undefined &&
          schedule.seconds[from] === start
        )
          return (
            frames[1]?.type === "fixed" &&
            frames[1].body === body &&
            frames[1].link === 0
          );
        return false;
      });
      if (releaseStatement >= 0) {
        const departed = departureOf(
          timed,
          pieces,
          body,
          releaseStatement,
          start,
        );
        if (!departed.success) return { ...departed, value: null };
        if (departed.value !== null)
          return {
            success: true,
            value: { centre, velocity: departed.value.linear },
          };
      }
    }
    return { success: true, value: { centre, velocity } };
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
  const { centre, velocity } = state.value;
  return { success: true, value: { centre, velocity } };
}
