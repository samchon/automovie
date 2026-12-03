import {
  IAutoMovieHeightRule,
  type IAutoMovieHeightSurface,
  IAutoMovieVector3,
  type IAutoMovieWorldGroundSample,
  type IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieEngineEnvelope } from "../../motion/AutoMovieEngineEnvelope";

export namespace readSurfaceGround {
  /*
   * Prepare the canonical surface height at XZ, without checking footprint
   * membership.
   */
  export function prepareSurfaceGround(
    surface: IAutoMovieHeightSurface,
  ): (x: number, z: number) => number {
    const rule: IAutoMovieHeightRule | undefined = surface.height;
    return rule === undefined
      ? prepareAnchoredHeight(surface)
      : prepareGroundRule(rule).height;
  }

  /*
   * Prepare the height of a world surface at XZ with its upward normal, without
   * checking footprint membership.
   */
  export function prepareSurfaceGroundSample(
    surface: IAutoMovieWorldSurface,
  ): (x: number, z: number) => IAutoMovieWorldGroundSample {
    return prepareGroundRule(surface.height).sample;
  }
}

/*
 * The readers of one height rule.
 */
interface IGroundRule {
  height: (x: number, z: number) => number;
  sample: (x: number, z: number) => IAutoMovieWorldGroundSample;
}

/*
 * Prepare one height rule for its height and its normal.
 */
function prepareGroundRule(rule: IAutoMovieHeightRule): IGroundRule {
  if (rule.kind === "constant")
    return {
      height: (): number => rule.value,
      sample: (): IAutoMovieWorldGroundSample => ({
        height: rule.value,
        normal: { x: 0, y: 1, z: 0 },
      }),
    };
  if (rule.kind === "plane") {
    const { originHeight, slopeX, slopeZ } = rule;
    function height(x: number, z: number): number {
      return originHeight + slopeX * x + slopeZ * z;
    }
    const normal: IAutoMovieVector3 | null = upwardNormal(
      -slopeX,
      1,
      -slopeZ,
    );
    return {
      height,
      sample: (x: number, z: number): IAutoMovieWorldGroundSample => ({
        height: height(x, z),
        normal: normal === null ? null : { ...normal },
      }),
    };
  }
  // Bilinear over the cell that contains the point's represented coordinates.
  const columnAt: (point: number) => ILatticeCellResult = prepareLatticeCell(
    rule.originX,
    rule.spacingX,
    rule.columns,
  );
  const rowAt: (point: number) => ILatticeCellResult = prepareLatticeCell(
    rule.originZ,
    rule.spacingZ,
    rule.rows,
  );
  const widthX: (point: number, index: number) => number = prepareLatticeWidth(
    rule.originX,
    rule.spacingX,
    rule.columns,
  );
  const widthZ: (point: number, index: number) => number = prepareLatticeWidth(
    rule.originZ,
    rule.spacingZ,
    rule.rows,
  );
  const stored: (column: number, row: number) => number =
    prepareHeightfieldSample(rule);
  function cornersOf(
    column: ILatticeCellResult,
    row: ILatticeCellResult,
  ): readonly [number, number, number, number] {
    return [
      stored(column.index, row.index),
      stored(column.index + 1, row.index),
      stored(column.index, row.index + 1),
      stored(column.index + 1, row.index + 1),
    ];
  }
  return {
    height: (x: number, z: number): number => {
      const column: ILatticeCellResult = columnAt(x);
      const row: ILatticeCellResult = rowAt(z);
      return bilinearHeight(cornersOf(column, row), column, row);
    },
    sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
      const column: ILatticeCellResult = columnAt(x);
      const row: ILatticeCellResult = rowAt(z);
      const corners: readonly [number, number, number, number] = cornersOf(
        column,
        row,
      );
      return {
        height: bilinearHeight(corners, column, row),
        normal: heightfieldNormal(
          corners,
          column.fraction,
          row.fraction,
          widthX(x, column.index),
          widthZ(z, row.index),
        ),
      };
    },
  };
}

/* The height inside a cell of its four corner heights. */
function bilinearHeight(
  [leftNear, rightNear, leftFar, rightFar]: readonly [
    number,
    number,
    number,
    number,
  ],
  column: ILatticeCellResult,
  row: ILatticeCellResult,
): number {
  const near: number = mix(leftNear, rightNear, column.fraction);
  const far: number = mix(leftFar, rightFar, column.fraction);
  return mix(near, far, row.fraction);
}

/*
 * Prepare a lattice for the represented width of its cells. Extrapolated height
 * is clamped.
 */
function prepareLatticeWidth(
  origin: number,
  spacing: number,
  count: number,
): (point: number, index: number) => number {
  return (point: number, index: number): number => {
    const from: number = origin + index * spacing;
    const to: number = origin + (index + 1) * spacing;
    return count <= 1 || from >= to || point < from || point > to
      ? 0
      : to - from;
  };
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
 * Prepare the two-anchor spelling of a level or single-plane patch.
 */
function prepareAnchoredHeight(
  surface: IAutoMovieHeightSurface,
): (x: number, z: number) => number {
  const anchor: IAutoMovieVector3 | undefined = surface.anchor;
  if (anchor === undefined) return (): number => 0;
  const rampTo: IAutoMovieVector3 | null = surface.rampTo ?? null;
  if (rampTo === null) return (): number => anchor.y;
  const ax: number = rampTo.x - anchor.x;
  const az: number = rampTo.z - anchor.z;
  const span: number = ax * ax + az * az;
  if (span < MIN_RAMP_AXIS) return (): number => anchor.y;
  const rise: number = rampTo.y - anchor.y;
  return (x: number, z: number): number => {
    const along: number = ((x - anchor.x) * ax + (z - anchor.z) * az) / span;
    return anchor.y + along * rise;
  };
}

/*
 * Prepare a lattice for which of its cells a coordinate falls in, and how far
 * across it.
 *
 * Start from the nominal lattice coordinate. Compare the two candidate knots at
 * the world positions the builder actually sampled, so a rounded location still
 * returns its own height. Only search when the estimate misses its cell.
 */
function prepareLatticeCell(
  origin: number,
  spacing: number,
  count: number,
): (point: number) => ILatticeCellResult {
  const last: number = Math.max(0, count - 2);
  const highest: number = Math.max(0, count - 1);
  return (point: number): ILatticeCellResult => {
    const coordinate: number = (point - origin) / spacing;
    const clamped: number = Math.min(Math.max(coordinate, 0), highest);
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
  };
}

/*
 * Prepare the stored samples, read with indices clamped into the declared grid.
 *
 * A record whose `samples` is shorter than `columns * rows` is refused by
 * validation; reading it here answers zero rather than `NaN`, so a placement
 * built on a malformed field is wrong in a way a reader can see instead of
 * poisoning every arithmetic downstream of it.
 */
function prepareHeightfieldSample(
  rule: IAutoMovieHeightRule.IHeightfield,
): (column: number, row: number) => number {
  return (column: number, row: number): number =>
    rule.samples[
      Math.min(Math.max(row, 0), rule.rows - 1) * rule.columns +
        Math.min(Math.max(column, 0), rule.columns - 1)
    ] ?? 0;
}

/*
 * Read an exact endpoint or interpolate two heights across a clamped fraction.
 */
function mix(from: number, to: number, fraction: number): number {
  if (fraction === 0) return from;
  if (fraction === 1) return to;
  const difference: number = to - from;
  return Math.abs(difference) < Infinity
    ? from + difference * fraction
    : AutoMovieEngineEnvelope.prepareLerp(from, to)(fraction);
}

interface ILatticeCellResult {
  index: number;
  fraction: number;
}
