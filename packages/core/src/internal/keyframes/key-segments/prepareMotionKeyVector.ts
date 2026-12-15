import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type {
  IAutoMovieCoreMotionKeyChannelVector as Vector,
} from "../../../motion/interpolation/IAutoMovieCoreMotionKeyChannelVector";
import { motionKeyBox } from "../prepareMotionKeyBounds";
import {
  bindMotionKeyMeasure,
  type IMotionKeyClock,
  type IMotionKeyMeasure,
} from "../prepareMotionKeyClock";
import type { Axis } from "./Axis";
import type { ICompiledMotionKeyChannel } from "./ICompiledMotionKeyChannel";
import type { ILaneInput } from "./ILaneInput";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";
import type { ISpan } from "./ISpan";
import type { Interpolation } from "./Interpolation";
import type { Refusal } from "./Refusal";
import { bindLanes } from "./bindLanes";
import { compile } from "./compile";
import { readPeaks } from "./readPeaks";

/** Prepare a vector through the same component compiler and joint speed proof. */
export function prepareMotionKeyVector(
  clock: IMotionKeyClock,
  channel: Vector,
  paths: IMotionKeySourcePaths,
  estimatePeak: boolean = true,
):
  | ICompiledMotionKeyChannel<
      IAutoMovieVector3,
      IAutoMovieVector3,
      Curve.IPreparedVector
    >
  | Refusal {
  const inputs: ILaneInput[] = (["x", "y", "z"] as const).map(
    (axis: Axis): ILaneInput => ({
      axis,
      values: channel.values.map(
        (value: IAutoMovieVector3): number => value[axis],
      ),
      interpolation: channel.interpolation.map(
        (key: Vector["interpolation"][number]): Interpolation =>
          key.type === "velocity"
            ? {
                type: "velocity",
                velocity: key.velocity[axis],
                ...(key.after === undefined ? {} : { after: key.after[axis] }),
              }
            : { type: key.type },
      ),
    }),
  );
  const result = compile(clock, inputs, paths, estimatePeak);
  if (!result.success) return result;
  const { lanes, spans } = result;
  const measure: IMotionKeyMeasure<IAutoMovieVector3, IAutoMovieVector3> =
    bindLanes(
      lanes,
      spans,
      (read: (axis: number) => number): IAutoMovieVector3 => ({
        x: read(0),
        y: read(1),
        z: read(2),
      }),
    );
  const segments: readonly Curve.IVectorSegment[] = Object.freeze(
    spans.map((span: ISpan, i: number): Curve.IVectorSegment =>
      Object.freeze({
        start: clock.times[i]!,
        end: clock.times[i + 1]!,
        box: motionKeyBox(span.hulls),
        speedBound: span.speedBound,
      }),
    ),
  );
  return {
    ...measure,
    prepared: Object.freeze({
      type: "vector",
      times: clock.times,
      segments,
      peak: readPeaks(spans),
      ...bindMotionKeyMeasure(clock, measure),
    }),
  };
}
