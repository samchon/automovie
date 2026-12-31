import type {
  IAutoMovieConvexSupportLoft,
  IAutoMovieConvexSupportLoftPlane,
  IAutoMovieConvexSupportLoftSpan,
  IAutoMovieGeometryError,
  IAutoMovieRealizeConvexSupportLoft,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { orient2d } from "../../binary64/orient2d";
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
  const planes: IAutoMovieConvexSupportLoftPlane[] = [];
  const lengths: number[] = [];
  const scales: number[] = [];
  const reference = input.loft.planes[0]!.normal;
  let left: readonly [number, number] | undefined;
  let right: readonly [number, number] | undefined;
  let opposite = false;
  let normalized = false;
  for (const [index, plane] of input.loft.planes.entries()) {
    const [x, z] = plane.normal;
    const greatest = Math.max(Math.abs(x), Math.abs(z));
    // Bring the length into the normal range before dividing either side
    // of the plane equation. A subnormal length can lose the direction.
    const scale = greatest > Number.MAX_VALUE / 2
      ? 0.5
      : greatest < powerOfTwo(-1022) ? powerOfTwo(600) : 1;
    const length: number = hypotBinary64(x * scale, z * scale);
    if (
      !plane.id.trim() ||
      names.has(plane.id) ||
      length === 0 ||
      length === Infinity
    )
      return refuseGeometry(
        "surface",
        "invalid-support-plane: unique identities and normals with a direction required",
        { path: `$input.loft.planes[${index}]`, value: plane },
      );
    names.add(plane.id);
    const divisor = Math.abs(length - 1) <= weldDistance(1) ? 1 : length;
    const normal: [number, number] = [x * scale / divisor, z * scale / divisor];
    if ((x !== 0 && normal[0] === 0) || (z !== 0 && normal[1] === 0))
      return invalid(`$input.loft.planes[${index}].normal`, plane.normal);
    planes.push({ id: plane.id, normal });
    normalized ||= divisor !== 1 || scale !== 1;
    lengths.push(divisor);
    scales.push(scale);
    // The two extreme rays on opposite sides of the first ray bound the
    // only remaining angular gap that could be at least half a turn.
    const side = orient2d(0, 0, ...reference, x, z);
    if (side > 0) {
      if (!left || orient2d(0, 0, ...left, x, z) > 0) left = plane.normal;
    } else if (side < 0) {
      if (!right || orient2d(0, 0, ...right, x, z) < 0) right = plane.normal;
    } else if (reference[0] !== 0 ? (reference[0] > 0) !== (x > 0) : (reference[1] > 0) !== (z > 0))
      opposite = true;
  }
  if (!left || !right || (!opposite && orient2d(0, 0, ...left, ...right) <= 0))
    return refuseGeometry(
      "surface",
      "unbounded-support-directions: oriented normals must surround the section",
      { path: "$input.loft.planes", value: input.loft.planes },
    );
  const spans: IAutoMovieConvexSupportLoftSpan[] = [];
  for (let i: number = 0; i < input.loft.spans.length; i++) {
    const field: IAutoMovieConvexSupportLoftSpan = input.loft.spans[i];
    const previous: IAutoMovieConvexSupportLoftSpan | undefined =
      input.loft.spans[i - 1];
    if (
      field.interval.lowerY === -Infinity ||
      field.interval.upperY === Infinity ||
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
    const offsets: IAutoMovieConvexSupportLoftSpan["offsets"] = [];
    for (let plane: number = 0; plane < field.offsets.length; plane++) {
      const coefficients: number[] = field.offsets[plane];
      if (coefficients.length !== 4)
        return invalid(`$input.loft.spans[${i}].offsets[${plane}]`, coefficients);
      const row: [number, number, number, number] = [0, 0, 0, 0];
      for (let q = 0; q < 4; ++q) {
        const value = coefficients[q]!;
        const offset = value * scales[plane]! / lengths[plane]!;
        // Dividing by the length of the normal can overflow or vanish.
        if (Math.abs(offset) === Infinity || (value !== 0 && offset === 0))
          return invalid(`$input.loft.spans[${i}].offsets[${plane}][${q}]`, value);
        row[q] = offset;
      }
      offsets.push(row);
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
    spans.push({ interval: field.interval, offsets });
  }
  const loft: IAutoMovieConvexSupportLoft = { planes, spans };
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
    normalized ? input.loft : loft,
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
