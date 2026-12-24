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
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { trackKnots } from "../frame-reading/trackKnots";
import type { IFramePlayer } from "../motion-measuring/IFramePlayer";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { curveKnots } from "../motion-measuring/curveKnots";
import { cutFrames } from "../motion-measuring/cutFrames";
import { laidFrame } from "../motion-measuring/laidFrame";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import type { IAddedFrame } from "./IAddedFrame";
import type { ITaken } from "./ITaken";

/**
 * Find what the played motion lacks of the additions on one frame, or name what is missing.
 *
 * An addition on a frame is laid by the solves, so the motion before the corrections does not hold
 * it. The frame has to stand off from there by the sum of its additions. What it lacks along one
 * of them was taken from it, shared by their sizes. Lengths and turns are read at the knots of
 * the motion and in the middle between them.
 *
 * @param parts Every addition on this frame in the same axes.
 * @param interval Seconds in which one of them lasts, inside the motion.
 */
export function takenFrames(
  context: IMeasureContext,
  laid: IAutoMovieStagedMotion,
  parts: readonly IAddedFrame[],
  interval: IAutoMovieMotionInterval,
): readonly ITaken[] | string {
  const { frame, seen } = parts[0]!;
  const asked: readonly IAutoMovieResolvedFrame[] = [seen, frame, laidFrame(frame)];
  const player: IFramePlayer = prepareFramePlayer(context, asked);
  const { start, end } = interval;
  const knots: readonly number[] = [
    ...cutFrames(context.motion, seen, frame, interval),
    ...cutFrames(laid, seen, frame, interval),
    ...trackKnots(context.tracks, [seen, frame]),
    ...parts.flatMap(({ move, turn }) => [...curveKnots(move, interval), ...curveKnots(turn, interval)]),
  ].filter((one) => one > start && one < end);
  const cuts: readonly number[] = [start, ...[...new Set(knots)].sort((a, b) => a - b), end];
  const seconds: readonly number[] = cuts.flatMap((one, index) => (index === 0 ? [one] : [(cuts[index - 1]! + one) / 2, one]));

  const found: Record<"move" | "turn", { taken: number; size: number }>[] = parts.map(() => ({
    move: { taken: 0, size: 0 }, turn: { taken: 0, size: 0 },
  }));
  for (const second of seconds) {
    const side: AutoMovieCompilerSide = second === start ? "right" : "left";
    const placed = player.place(asked, second, side);
    if ("type" in placed) return placed.missing;
    const [axes, now, then] = placed.map(({ at }) => at);
    const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(axes!.rotation);
    const apart: Record<"move" | "turn", IAutoMovieVector3> = {
      move: AutoMovieGeometryQuaternion.rotateVector(back, AutoMovieGeometryVector3.subtract(now!.position, then!.position)),
      turn: AutoMovieGeometryQuaternion.rotateVector(back, turnBetween(then!.rotation, now!.rotation)),
    };
    for (const kind of ["move", "turn"] as const) {
      const wanted: readonly IAutoMovieVector3[] = parts.map((one) => readVector(one[kind], second, side));
      const sum: IAutoMovieVector3 = wanted.reduce(AutoMovieGeometryVector3.add, { x: 0, y: 0, z: 0 });
      const lacks: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(sum, apart[kind]);
      const whole: number = wanted.reduce((total, one) => total + AutoMovieGeometryVector3.length(one), 0);
      for (const [number, one] of wanted.entries()) {
        const size: number = AutoMovieGeometryVector3.length(one);
        if (size === 0) continue;
        const most = found[number]![kind];
        most.size = Math.max(most.size, size);
        most.taken = Math.max(most.taken, Math.min(size, Math.max(0, AutoMovieGeometryVector3.dot(lacks, one)) / whole));
      }
    }
  }
  return parts.flatMap(({ addition }, number) => [{ addition, ...found[number]!.move }, { addition, ...found[number]!.turn }]);
}

/** The turn from one attitude to another in the axes of the world, degrees. */
function turnBetween(from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): IAutoMovieVector3 {
  const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(to, AutoMovieGeometryQuaternion.inverse(from));
  const turn: Float64Array = new Float64Array(3);
  AutoMovieGeometryRotationVectorOperations.vectorOfTurn(x, y, z, w, turn, 0);
  return AutoMovieGeometryVector3.scale({ x: turn[0]!, y: turn[1]!, z: turn[2]! }, AutoMovieGeometryRotationOperations.RAD2DEG);
}

function readVector(curve: IAutoMovieStagedCurve, second: number, side: AutoMovieCompilerSide): IAutoMovieVector3 {
  const values: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values);
  return { x: values[0]!, y: values[1]!, z: values[2]! };
}
