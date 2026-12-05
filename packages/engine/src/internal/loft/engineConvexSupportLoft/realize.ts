import type { IAutoMovieConvexSupportLoftSpan, IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";
import type { IAutoMovieSupportLoftPlan64 } from "../IAutoMovieSupportLoftPlan64";
import { emitSupportLoft64 } from "../emitSupportLoft64";
import { planSupportLoft64 } from "../planSupportLoft64";

import { isValidControls } from "./isValidControls";

/**
 * Generate an open lateral mesh from cubic support coefficients.
 *
 * Throws for incomplete fields, exhausted budgets, duplicate or non-unit
 * planes, or plane normals that leave a direction unbounded.
 */
export function realize(
  input: IAutoMovieRealizeConvexSupportLoft.IInput,
): IAutoMovieRealizeConvexSupportLoft.IResult {
  if (
    !input.loft.spans.length ||
    !isValidControls(input) ||
    !input.topologyDomain.trim() ||
    input.loft.planes.length < 3 ||
    input.loft.planes.length > input.maxPlanes
  )
    throw new Error(
      "invalid-support-loft: complete fields and positive work budgets required",
    );
  const names: Set<string> = new Set();
  const angles: number[] = [];
  for (const plane of input.loft.planes) {
    if (
      !plane.id.trim() ||
      names.has(plane.id) ||
      Math.abs(Math.hypot(...plane.normal) - 1) > 64 * Number.EPSILON
    )
      throw new Error(
        "invalid-support-plane: unique identities and unit XZ normals required",
      );
    names.add(plane.id);
    angles.push(Math.atan2(plane.normal[1], plane.normal[0]));
  }
  angles.sort((a: number, b: number): number => a - b);
  for (let i: number = 0; i < angles.length; i++)
    if (
      (i + 1 === angles.length ? angles[0] + 2 * Math.PI : angles[i + 1]) -
        angles[i] >=
      Math.PI
    )
      throw new Error(
        "unbounded-support-directions: oriented normals must surround the section",
      );
  for (let i: number = 0; i < input.loft.spans.length; i++) {
    const field: IAutoMovieConvexSupportLoftSpan = input.loft.spans[i];
    const previous: IAutoMovieConvexSupportLoftSpan | undefined =
      input.loft.spans[i - 1];
    if (
      field.interval.lowerY >= field.interval.upperY ||
      (previous !== undefined &&
        previous.interval.upperY !== field.interval.lowerY) ||
      field.offsets.length !== input.loft.planes.length
    )
      throw new Error(
        "invalid-support-span: ordered adjacent intervals and every plane offset required",
      );
    for (let plane: number = 0; plane < field.offsets.length; plane++) {
      const coefficients: number[] = field.offsets[plane];
      if (
        coefficients.length !== 4 ||
        (previous !== undefined &&
          previous.offsets[plane][3] !== coefficients[0])
      )
        throw new Error(
          "invalid-support-coefficients: complete cubic controls and exact shared endpoints required",
        );
    }
  }
  const plan: IAutoMovieSupportLoftPlan64 = planSupportLoft64(
    input.loft,
    input.minimumDirectionSine,
    input.tolerance,
    input.maxEvents,
    input.maxCells,
  );
  return emitSupportLoft64(plan, input.topologyDomain, input.maxVertices);
}
