import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coversShift } from "../frame-adding/coversShift";
import { trackKnots } from "../frame-reading/trackKnots";
import { readVectorCurve } from "../mass-movement/readVectorCurve";
import type { IFramePlayer } from "../motion-measuring/IFramePlayer";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { cutFrames } from "../motion-measuring/cutFrames";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import { curveEnd } from "../staged-motion/curveEnd";
import type { IAddedFrame } from "./IAddedFrame";
import type { ITaken } from "./ITaken";
import { activeShifts } from "./activeShifts";
import { shiftSeconds } from "./shiftSeconds";

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/**
 * Measure loss along each active shift in world axes. The solver hands on
 * a common goal under the first statement. A separate goal for a target
 * takes precedence over that common one. Never extend a goal across a gap.
 *
 * Inspect both sides of cuts and extrema of the unrotated curves. The
 * projection on a moving axis is sampled between these seconds as well.
 */
export function takenFrames(
  context: IMeasureContext,
  parts: readonly IAddedFrame[],
): readonly (ITaken | { readonly addition: number; readonly missing: string })[] {
  const { frame } = parts[0]!;
  const interval: IAutoMovieMotionInterval = {
    start: parts.reduce((s, part) => Math.min(s, part.interval.start), Infinity),
    end: parts.reduce((s, part) => Math.max(s, part.interval.end), -Infinity),
  };
  const asked = [frame, ...parts.map(({ seen }) => seen)];
  const player: IFramePlayer = prepareFramePlayer(context, asked);
  const goals = new Set<IAutoMovieStagedCurve>();
  for (const { wanted } of parts)
    for (const { place, attitude } of wanted) {
      if (place) goals.add(place);
      if (attitude) goals.add(attitude);
    }
  const { time } = context.staging.staging.tolerance;
  const knots = new Set<number>([
    interval.start, interval.end,
    ...trackKnots(context.tracks, asked),
    ...asked.flatMap((one) => cutFrames(context.motion, WORLD, one, interval)),
    ...[...goals].flatMap((one) => shiftSeconds(one, interval, time)),
    ...parts.flatMap(({ move, turn, interval: own }) => [
      own.start, own.end, ...shiftSeconds(move, own, time), ...shiftSeconds(turn, own, time),
    ]),
  ]);
  const cuts = [...knots].filter((at) => interval.start <= at && at <= interval.end)
    .sort((a, b) => a - b);
  const missing = new Map<number, string>();
  const partsAt = activeShifts(parts.map((part) => part.interval));
  const shared = indexGoals([...goals]);
  const ownGoals = parts.map(({ wanted }) => ({
    place: indexGoals(wanted.flatMap(({ place }) => place ?? [])),
    attitude: indexGoals(wanted.flatMap(({ attitude }) => attitude ?? [])),
  }));
  const found = parts.map(({ addition }) => ({
    move: { addition, size: 0, taken: 0 },
    turn: { addition, size: 0, taken: 0 },
  }));
  for (const [index, second] of cuts.entries()) {
    if (index > 0) {
      const from = cuts[index - 1]!;
      const middle = from + (second - from) / 2;
      if (from < middle && middle < second) inspect(middle, "right");
      inspect(second, "left");
    }
    if (
      index + 1 < cuts.length ||
      parts.some((one) => one.interval.start === second && one.interval.end === second)
    )
      inspect(second, "right");
  }
  return [
    ...found.flatMap(({ move, turn }) => [move, turn]),
    ...Array.from(missing, ([addition, reason]) => ({ addition, missing: reason })),
  ];

  function inspect(second: number, side: AutoMovieCompilerSide): void {
    const active = partsAt(second, side).flatMap((index) => {
      const part = parts[index]!;
      const shift = (curve: IAutoMovieStagedCurve) =>
        coversShift(curve, second, side)
          ? readVectorCurve(curve, second, side)
          : null;
      const move = shift(part.move);
      const turn = shift(part.turn);
      if (!move && !turn) return [];
      return [{ part, index, move, turn }];
    });
    if (active.length === 0) return;
    const frames = active.length === parts.length
      ? asked
      : [frame, ...active.map(({ part }) => part.seen)];
    const placed = player.place(frames, second, side);
    if ("type" in placed) {
      for (const { part } of active) missing.set(part.addition, placed.missing);
      return;
    }
    const now = placed[0]!.at;
    for (const kind of ["move", "turn"] as const) {
      const field = kind === "move" ? "place" : "attitude";
      const sizes = active.map((one) =>
        one[kind] ? AutoMovieGeometryVector3.length(one[kind]) : 0,
      );
      const whole = sizes.reduce((sum, size) => sum + size, 0);
      if (whole === 0) continue;
      const joint = shared(second, side).filter((curve) => curve.kind === field);
      const lacks = new Map<IAutoMovieStagedCurve, IAutoMovieVector3>();
      for (const [number, { part, index, [kind]: added }] of active.entries()) {
        const size = sizes[number]!;
        if (!added || size === 0) continue;
        const most = found[index]![kind];
        most.size = Math.max(most.size, size);
        const goal = ownGoals[index]![field](second, side)[0] ??
          (part.wanted.length === 0 && joint.length === 1 ? joint[0] : null);
        if (!goal) {
          missing.set(
            part.addition,
            kind === "move"
              ? "place to which the additions led this frame"
              : "attitude to which the additions led this frame",
          );
          continue;
        }
        let lack = lacks.get(goal);
        if (!lack) {
          lack = kind === "move"
            ? AutoMovieGeometryVector3.subtract(readVectorCurve(goal, second, side), now.position)
            : turnBetween(now.rotation, readAttitude(goal, second, side));
          lacks.set(goal, lack);
        }
        const vector = AutoMovieGeometryQuaternion.rotateVector(
          placed[number + 1]!.at.rotation,
          added,
        );
        const loss = Math.max(0, AutoMovieGeometryVector3.dot(lack, vector)) /
          whole;
        most.taken = Math.max(most.taken, Math.min(size, loss));
      }
    }
  }
}

/** The goals whose own curves cover the requested side of a cut. */
function indexGoals(curves: readonly IAutoMovieStagedCurve[]) {
  const at = activeShifts(curves.map((curve) => ({ start: curve.times[0]!, end: curveEnd(curve) })));
  return (second: number, side: AutoMovieCompilerSide): readonly IAutoMovieStagedCurve[] =>
    at(second, side).map((index) => curves[index]!);
}

/** The turn from one attitude to another in the axes of the world, degrees. */
function turnBetween(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(
    to,
    AutoMovieGeometryQuaternion.inverse(from),
  );
  const turn: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(x, y, z, w, turn, 0);
  return AutoMovieGeometryVector3.scale(
    { x: turn[0]!, y: turn[1]!, z: turn[2]! },
    AutoMovieGeometryRotationOperations.RAD2DEG,
  );
}

function readAttitude(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieQuaternion {
  const values: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    side,
    values,
  );
  return AutoMovieGeometryQuaternion.normalize({
    x: values[0]!,
    y: values[1]!,
    z: values[2]!,
    w: values[3]!,
  });
}
