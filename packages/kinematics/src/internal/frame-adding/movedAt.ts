import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { sideWithin } from "../schedule-setting/sideWithin";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovedSource } from "./IMovedSource";
import { listActive } from "./listActive";

/**
 * Tell where additions want their frames at one second, for the solve of a pose there.
 *
 * A frame has one entry, under the first addition that moves it at that second. So one whose
 * addition is over is asked for by the next one.
 */
export function movedAt(
  frames: readonly IMovedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  sources?: ReadonlyMap<IMovedFrame, IMovedSource>,
): readonly AutoMovieKinematicsStatementMeasuring.IMoved[] {
  return listActive(frames, second, side).flatMap(({ frame, target }) => {
    const { interval, curves, shift, turn, keeps } = frame;
    const limit: AutoMovieCompilerSide = sideWithin(interval, second, side);
    const source = sources?.get(frame);
    const placed = source ? source.read(second, limit) : readFrameCurves(curves.place, curves.attitude, second, limit);
    // An unavailable target has already reported its source failure.
    if (placed === null) return [];
    const { at, velocity } = placed;
    return { statement: target.statement, target: target.target, at, velocity, shift, turn, ...(keeps && { keeps }) };
  });
}
