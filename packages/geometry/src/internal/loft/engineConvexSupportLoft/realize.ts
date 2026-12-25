import type {
  IAutoMovieConvexSupportLoft,
  IAutoMovieConvexSupportLoftPlane,
  IAutoMovieConvexSupportLoftSpan,
  IAutoMovieGeometryError,
  IAutoMovieRealizeConvexSupportLoft,
  IAutoMovieResult,
} from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { weldDistance } from "../../mesh-topology/weldDistance";
import { emitSupportLoft64 } from "../emitSupportLoft64";
import { placeSectionSpans } from "../placeSectionSpans";
import { planSupportLoft64 } from "../planSupportLoft64";
import { isValidControls } from "./isValidControls";

/**
 * Generate an open lateral mesh from cubic support coefficients.
 *
 * Validate the fields before planning, then emit the admitted intervals. The
 * offsets of a plane belong to its normal, so a normal of another length than one
 * keeps its plane, and both are taken over that length.
 */
export function realize(
  input: IAutoMovieRealizeConvexSupportLoft.IInput,
): IAutoMovieResult<
  IAutoMovieRealizeConvexSupportLoft.IResult,
  IAutoMovieGeometryError,
  IAutoMovieRealizeConvexSupportLoft.IResult | null
> {
  function invalid(
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    return refuseGeometry(
      "surface",
      "invalid-support-loft: complete fields and positive work budgets required",
      { path, value },
    );
  }
  if (!input.loft.spans.length) return invalid("$input.loft.spans", 0);
  if (!isValidControls(input)) return invalid("$input", input);
  if (!input.topologyDomain.trim())
    return invalid("$input.topologyDomain", input.topologyDomain);
  if (
    input.loft.planes.length < 3 ||
    input.loft.planes.length > input.maxPlanes
  )
    return invalid("$input.loft.planes", input.loft.planes.length);
  const names: Set<string> = new Set();
  const angles: number[] = [];
  const lengths: number[] = [];
  for (const [index, plane] of input.loft.planes.entries()) {
    const length: number = hypotBinary64(plane.normal[0], plane.normal[1]);
    if (
      !plane.id.trim() ||
      names.has(plane.id) ||
      !(length > 0 && length < Infinity)
    )
      return refuseGeometry(
        "surface",
        "invalid-support-plane: unique identities and normals with a direction required",
        { path: `$input.loft.planes[${index}]`, value: plane },
      );
    names.add(plane.id);
    angles.push(atan2Binary64(plane.normal[1], plane.normal[0]));
    lengths.push(Math.abs(length - 1) <= weldDistance(1) ? 1 : length);
  }
  angles.sort((a: number, b: number): number => a - b);
  for (let i: number = 0; i < angles.length; i++)
    if (
      (i + 1 === angles.length ? angles[0] + 2 * Math.PI : angles[i + 1]) -
        angles[i] >=
      Math.PI
    )
      return refuseGeometry(
        "surface",
        "unbounded-support-directions: oriented normals must surround the section",
        { path: "$input.loft.planes", value: input.loft.planes },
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
      return refuseGeometry(
        "surface",
        "invalid-support-span: ordered adjacent intervals and every plane offset required",
        { path: `$input.loft.spans[${i}]`, value: field },
      );
    for (let plane: number = 0; plane < field.offsets.length; plane++) {
      const coefficients: number[] = field.offsets[plane];
      if (
        previous !== undefined &&
        previous.offsets[plane][3] !== coefficients[0]
      )
        return refuseGeometry(
          "surface",
          "invalid-support-coefficients: exact shared endpoints required",
          { path: `$input.loft.spans[${i}].offsets[${plane}][0]`, value: coefficients[0] },
        );
    }
  }
  const loft: IAutoMovieConvexSupportLoft = {
    planes: input.loft.planes.map(
      ({ id, normal }, plane): IAutoMovieConvexSupportLoftPlane => ({
        id,
        normal: [normal[0] / lengths[plane]!, normal[1] / lengths[plane]!],
      }),
    ),
    spans: input.loft.spans.map(
      ({ interval, offsets }): IAutoMovieConvexSupportLoftSpan => ({
        interval,
        offsets: offsets.map(([a, b, c, d], plane) => [
          a! / lengths[plane]!,
          b! / lengths[plane]!,
          c! / lengths[plane]!,
          d! / lengths[plane]!,
        ]),
      }),
    ),
  };
  const placed: ReturnType<typeof placeSectionSpans> = placeSectionSpans(
    input.loft.spans.map((span) => span.interval),
    input.frames,
  );
  if (!placed.success) return placed;
  const plan: ReturnType<typeof planSupportLoft64> = planSupportLoft64(
    loft,
    input.minimumDirectionSine,
    input.tolerance,
    input.maxEvents,
    input.maxCells,
    placed.value,
  );
  if (!plan.success && plan.value === null) return { ...plan, value: null };
  const emitted: ReturnType<typeof emitSupportLoft64> = emitSupportLoft64(
    plan.value!,
    input.topologyDomain,
    input.maxVertices,
    placed.value,
  );
  if (plan.success) return emitted;
  return {
    success: false,
    value: emitted.value,
    errors: [...plan.errors, ...(emitted.success ? [] : emitted.errors)],
    warnings: [...(plan.warnings ?? []), ...(emitted.warnings ?? [])],
  };
}
