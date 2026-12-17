import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";

/** Equal steps over a part of a circle. */
export interface IModelArc {
  /** The angle of each corner, radians; a whole circle does not repeat the first. */
  readonly angles: readonly number[];

  /** The signed step, radians. */
  readonly step: number;

  /** Whether the last corner is the first again. */
  readonly full: boolean;
}

/**
 * Divide a part of a circle into equal steps.
 *
 * A whole turn is one within `Precision::Angular`, as `BRepPrim_OneAxis::HasSides`
 * of OCCT `e9852726ce` takes it, so the rounding of `270 - 180 / n` to `630 -
 * 180 / n` neither opens nor oversteps it. A step of half a turn or more bounds
 * no flat sector, which OpenJSCAD's `extrudeRotate` and `ellipse` refuse as fewer
 * than three segments.
 *
 * @param from First angle, degrees.
 * @param to Last angle, degrees; below `from` the steps run backwards.
 * @param segments Steps between them.
 * @throws {Error} If the arc is no part of a circle or a step is too wide.
 */
export function divideModelArc(
  from: number,
  to: number,
  segments: number,
): IModelArc {
  if (!Number.isInteger(segments) || segments < 1)
    throw new Error(`its ${segments} segments are no positive whole number`);
  const span: number = Math.abs(to - from);
  const full: boolean = Math.abs(span - 360) * DEG2RAD <= ANGULAR;
  if (!(Number.isFinite(from) && span > 0 && (span < 360 || full)))
    throw new Error(`its arc from ${from} to ${to} degrees is no part of a circle`);
  if (!(span / segments < 180))
    throw new Error(
      `its ${segments} segments over ${span} degrees turn half a circle or more each`,
    );
  const step: number = ((to - from) / segments) * DEG2RAD;
  return {
    angles: Array.from(
      { length: full ? segments : segments + 1 },
      (_: unknown, k: number): number => from * DEG2RAD + k * step,
    ),
    step,
    full,
  };
}

/**
 * Divide the arc a turned shape states, the whole circle when it states none.
 *
 * @throws {Error} Also if the arc runs backwards.
 */
export function divideModelCircle(
  arc: IAutoMovieModelShapeTube.IArc | undefined,
  segments: number,
): IModelArc {
  const { from, to }: IAutoMovieModelShapeTube.IArc = arc ?? { from: 0, to: 360 };
  if (!(to > from))
    throw new Error(`its arc from ${from} to ${to} degrees is no part of a circle`);
  return divideModelArc(from, to, segments);
}

/** `Precision::Angular` of OCCT's `Precision.hxx`, radians. */
export const ANGULAR: number = 1e-12;
