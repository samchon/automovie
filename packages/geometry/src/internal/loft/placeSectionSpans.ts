import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMoviePhysicalYInterval,
  IAutoMoviePlaneFrame,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISectionSpan } from "./ISectionSpan";
import { framedSectionSpan } from "./framedSectionSpan";
import { straightSectionSpan } from "./straightSectionSpan";

/** Prepare where the sections of every span lie, with or without frames. */
export function placeSectionSpans(
  intervals: readonly IAutoMoviePhysicalYInterval[],
  frames: readonly IAutoMoviePlaneFrame[] | undefined,
): IAutoMovieResult<ISectionSpan[], IAutoMovieGeometryError, null> {
  if (frames === undefined)
    return { success: true, value: intervals.map(straightSectionSpan) };
  const refuse = (
    reason: string,
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =>
    refuseGeometry("surface", `invalid-section-frames: ${reason}`, {
      path,
      value,
    });
  if (frames.length !== intervals.length + 1)
    return refuse(
      "one frame for each station required",
      "$input.frames",
      frames.length,
    );
  for (const [index, frame] of frames.entries()) {
    if (![frame.origin, frame.u, frame.v, frame.n].every((axis) =>
      axis.every((value) => Math.abs(value) < Infinity)))
      return refuse("finite frame coordinates required", `$input.frames[${index}]`, frame);
    const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(frame.u, frame.v);
    // A unit axis, a right angle and their cross each round a few times.
    if (
      Math.max(
        ...[frame.u, frame.v].map((a): number => Math.abs(AutoMovieGeometrySolidVector.norm(a) - 1)),
        Math.abs(AutoMovieGeometrySolidVector.dot(frame.u, frame.v)),
        AutoMovieGeometrySolidVector.distance(normal, frame.n),
      ) >
      64 * Number.EPSILON
    )
      return refuse(
        "three unit axes at right angles with u cross v along n required",
        `$input.frames[${index}]`,
        frame,
      );
  }
  const spans: ISectionSpan[] = [];
  for (let index: number = 0; index < intervals.length; index++) {
    const span: ISectionSpan | string = framedSectionSpan(
      frames[index]!,
      frames[index + 1]!,
    );
    if (typeof span === "string")
      return refuse(span, `$input.frames[${index + 1}]`, frames[index + 1]);
    spans.push(span);
  }
  return { success: true, value: spans };
}
