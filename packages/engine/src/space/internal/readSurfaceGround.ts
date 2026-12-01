import {
  IAutoMovieHeightRule,
  type IAutoMovieHeightSurface,
  IAutoMovieVector3,
  type IAutoMovieWorldGroundSample,
  type IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieEngineEnvelope } from "../../motion/AutoMovieEngineEnvelope";

/*
 * Evaluate the canonical surface height at XZ without checking footprint
 * membership.
 */
export function readSurfaceGround(
  surface: IAutoMovieHeightSurface,
  x: number,
  z: number,
): number;
export function readSurfaceGround(
  surface: IAutoMovieWorldSurface,
  x: number,
  z: number,
  paired: true,
): IAutoMovieWorldGroundSample;
export function readSurfaceGround(
  surface: IAutoMovieHeightSurface,
  x: number,
  z: number,
  paired: boolean = false,
): number | IAutoMovieWorldGroundSample {
  const rule: IAutoMovieHeightRule | undefined = surface.height;
  if (rule === undefined) return anchoredHeightAt(surface, x, z);
  if (rule.kind === "constant")
    return paired
      ? { height: rule.value, normal: { x: 0, y: 1, z: 0 } }
      : rule.value;
  if (rule.kind === "plane") {
    const height: number =
      rule.originHeight + rule.slopeX * x + rule.slopeZ * z;
    return paired
      ? { height, normal: upwardNormal(-rule.slopeX, 1, -rule.slopeZ) }
      : height;
  }
  // Bilinear over the cell that contains the point's represented coordinates.
  const column: ISurfaceHeightAtColumn = latticeCell(
    x,
    rule.originX,
    rule.spacingX,
    rule.columns,
  );
  const row: ISurfaceHeightAtRow = latticeCell(
    z,
    rule.originZ,
    rule.spacingZ,
    rule.rows,
  );
  const leftNear: number = heightfieldSample(rule, column.index, row.index);
  const rightNear: number = heightfieldSample(
    rule,
    column.index + 1,
    row.index,
  );
  const leftFar: number = heightfieldSample(rule, column.index, row.index + 1);
  const rightFar: number = heightfieldSample(
    rule,
    column.index + 1,
    row.index + 1,
  );
  const near: number = mix(leftNear, rightNear, column.fraction);
  const far: number = mix(leftFar, rightFar, column.fraction);
  const height: number = mix(near, far, row.fraction);
  if (!paired) return height;
  return {
    height,
    normal: heightfieldNormal(
      [leftNear, rightNear, leftFar, rightFar],
      column.fraction,
      row.fraction,
      latticeWidth(x, rule.originX, rule.spacingX, rule.columns, column.index),
      latticeWidth(z, rule.originZ, rule.spacingZ, rule.rows, row.index),
    ),
  };
}

/* Use the selected cell's represented width. Extrapolated height is clamped. */
function latticeWidth(
  point: number,
  origin: number,
  spacing: number,
  count: number,
  index: number,
): number {
  const from: number = origin + index * spacing;
  const to: number = origin + (index + 1) * spacing;
  return count <= 1 || from >= to || point < from || point > to ? 0 : to - from;
}

/* Each bilinear partial is a linear blend of the two parallel edge slopes. */
function heightfieldNormal(
  [a, b, c, d]: readonly [number, number, number, number],
  x: number,
  z: number,
  widthX: number,
  widthZ: number,
): IAutoMovieVector3 | null {
  const slopeX: number = widthX === 0 ? 0 : mix(b - a, d - c, z) / widthX;
  const slopeZ: number = widthZ === 0 ? 0 : mix(c - a, d - b, x) / widthZ;
  if (Number.isFinite(slopeX) && Number.isFinite(slopeZ))
    return upwardNormal(-slopeX, 1, -slopeZ);

  // Scale opposing extreme samples before subtraction. Then use a common
  // horizontal width factor so that even a tall, narrow cell can be normalized.
  const riseX: number = widthX === 0 ? 0 : mix(b / 2 - a / 2, d / 2 - c / 2, z);
  const riseZ: number = widthZ === 0 ? 0 : mix(c / 2 - a / 2, d / 2 - b / 2, x);
  const width: number = Math.min(
    1,
    riseX === 0 ? 1 : widthX,
    riseZ === 0 ? 1 : widthZ,
  );
  const sx: number = scaledRatio(riseX, width, widthX);
  const sz: number = scaledRatio(riseZ, width, widthZ);
  const scale: number = Math.max(Math.abs(sx), width, Math.abs(sz));
  return upwardNormal(-sx / scale, width / scale / 2, -sz / scale);
}

function scaledRatio(value: number, scale: number, divisor: number): number {
  if (value === 0) return 0;
  const quotient: number = value / divisor;
  return Number.isFinite(quotient)
    ? quotient * scale
    : value * (scale / divisor);
}

function upwardNormal(
  x: number,
  y: number,
  z: number,
): IAutoMovieVector3 | null {
  const scale: number = Math.max(Math.abs(x), y, Math.abs(z));
  if (!(scale > 0) || !Number.isFinite(scale)) return null;
  const length: number = Math.hypot(x / scale, y / scale, z / scale);
  return {
    x: x / scale / length || 0,
    y: Math.max(Number.MIN_VALUE, y / scale / length),
    z: z / scale / length || 0,
  };
}

/*
 * Squared XZ ramp span below this square-metre threshold reads as flat.
 */
const MIN_RAMP_AXIS: number = 1e-9;

/*
 * The two-anchor spelling of a level or single-plane patch.
 */
function anchoredHeightAt(
  surface: IAutoMovieHeightSurface,
  x: number,
  z: number,
): number {
  const anchor: IAutoMovieVector3 | undefined = surface.anchor;
  if (anchor === undefined) return 0;
  const rampTo: IAutoMovieVector3 | null = surface.rampTo ?? null;
  if (rampTo === null) return anchor.y;
  const ax: number = rampTo.x - anchor.x;
  const az: number = rampTo.z - anchor.z;
  const span: number = ax * ax + az * az;
  if (span < MIN_RAMP_AXIS) return anchor.y;
  const t: number = ((x - anchor.x) * ax + (z - anchor.z) * az) / span;
  return anchor.y + t * (rampTo.y - anchor.y);
}

/*
 * Which cell of a lattice a coordinate falls in, and how far across it.
 *
 * Start from the nominal lattice coordinate. Compare the two candidate knots at
 * the world positions the builder actually sampled, so a rounded location still
 * returns its own height. Only search when the estimate misses its cell.
 */
function latticeCell(
  point: number,
  origin: number,
  spacing: number,
  count: number,
): ILatticeCellResult {
  const coordinate: number = (point - origin) / spacing;
  const last: number = Math.max(0, count - 2);
  const clamped: number = Math.min(
    Math.max(coordinate, 0),
    Math.max(0, count - 1),
  );
  const estimate: number = Math.min(Math.floor(clamped), last);
  let index: number = estimate;
  let from: number = origin + index * spacing;
  let to: number = origin + (index + 1) * spacing;
  if (count <= 1 || from >= to) return { index, fraction: clamped - index };

  if (point < from || point > to) {
    if (index === 0 && point < from) return { index, fraction: 0 };
    if (index === last && point > to) return { index, fraction: 1 };

    let low: number = point < from ? 0 : index + 1;
    let high: number = point < from ? index : count - 1;
    while (high - low > 1) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (origin + middle * spacing <= point) low = middle;
      else high = middle;
    }
    index = low;
    from = origin + low * spacing;
    to = origin + high * spacing;
  }
  if (point <= from) return { index, fraction: 0 };
  if (point >= to) return { index, fraction: 1 };

  const width: number = to - from;
  return {
    index,
    fraction:
      index === estimate &&
      width === spacing &&
      from - origin === index * spacing
        ? clamped - index
        : (point - from) / width,
  };
}

/*
 * One stored sample, with its indices clamped into the declared grid.
 *
 * A record whose `samples` is shorter than `columns * rows` is refused by
 * validation; reading it here answers zero rather than `NaN`, so a placement
 * built on a malformed field is wrong in a way a reader can see instead of
 * poisoning every arithmetic downstream of it.
 */
function heightfieldSample(
  rule: IAutoMovieHeightRule.IHeightfield,
  column: number,
  row: number,
): number {
  return (
    rule.samples[
      Math.min(Math.max(row, 0), rule.rows - 1) * rule.columns +
        Math.min(Math.max(column, 0), rule.columns - 1)
    ] ?? 0
  );
}

/*
 * Read an exact endpoint or interpolate two heights across a clamped fraction.
 */
function mix(from: number, to: number, progress: number): number {
  if (progress === 0) return from;
  if (progress === 1) return to;
  const difference: number = to - from;
  return Math.abs(difference) < Infinity
    ? from + difference * progress
    : AutoMovieEngineEnvelope.lerp(from, to, progress);
}

interface ISurfaceHeightAtColumn {
  index: number;
  fraction: number;
}

interface ISurfaceHeightAtRow {
  index: number;
  fraction: number;
}

interface ILatticeCellResult {
  index: number;
  fraction: number;
}
