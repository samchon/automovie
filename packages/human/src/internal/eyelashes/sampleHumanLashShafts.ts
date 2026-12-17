import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { readHumanLashFrame } from "./readHumanLashFrame";
import { turnHumanLash } from "./turnHumanLash";

/**
 * Pose every lash of one side on the current skin.
 *
 * Each shaft is planar. Piece `k` of `segments` is the circular arc between
 * the exact directions `turnHumanLash` gives at its ends, so its chord is
 * `h sin(d / 2) / (d / 2)` along their mean for turn `d` over length `h`.
 * The pieces' turns sum to the curl exactly, and the polyline's vertices lie
 * on the varying-curvature centreline up to the arc-per-piece approximation.
 * The result depends only on the posed positions the roots read.
 *
 * @param rows The side's rows.
 * @param segments Pieces per shaft.
 * @param positions Current skin positions, metres.
 * @param out Receives the shafts.
 * @throws {Error} If a posed root has no tangent or margin depth.
 */
export function sampleHumanLashShafts(
  rows: readonly IHumanLashRow[],
  segments: number,
  positions: ArrayLike<number>,
  out: IHumanLashShafts,
): void {
  const frame: Float64Array = new Float64Array(12);
  const stride: number = 3 * (segments + 1);
  let lash: number = 0;
  for (const row of rows) {
    const ratio: number = row.law.curvatureRatio;
    for (const root of row.roots) {
      write(root, ratio, lash++);
    }
  }

  function write(root: IHumanLashRoot, ratio: number, index: number): void {
    if (!(readHumanLashFrame(positions, root, frame) > 0))
      throw new Error(
        `The ${root.side} ${root.row} lash ${root.order} has a degenerate posed margin at vertex ${root.edge[1]}`,
      );
    const cos: number = Math.cos(root.fan);
    const sin: number = Math.sin(root.fan);
    // f and t are orthonormal, so the fanned axis is a unit vector normal to a.
    const gx: number = cos * frame[6]! + sin * frame[3]!;
    const gy: number = cos * frame[7]! + sin * frame[4]!;
    const gz: number = cos * frame[8]! + sin * frame[5]!;
    const ax: number = frame[9]!;
    const ay: number = frame[10]!;
    const az: number = frame[11]!;
    const plane: number = 6 * index;
    out.planes[plane] = gx;
    out.planes[plane + 1] = gy;
    out.planes[plane + 2] = gz;
    out.planes[plane + 3] = ax;
    out.planes[plane + 4] = ay;
    out.planes[plane + 5] = az;
    const points: Float64Array = out.points;
    let offset: number = stride * index;
    points[offset] = frame[0]!;
    points[offset + 1] = frame[1]!;
    points[offset + 2] = frame[2]!;
    const piece: number = root.length / segments;
    let from: number = turnHumanLash(root.lift, root.curl, ratio, 0);
    for (let k: number = 1; k <= segments; ++k) {
      const to: number = turnHumanLash(
        root.lift,
        root.curl,
        ratio,
        k / segments,
      );
      const half: number = (to - from) / 2;
      const chord: number = half === 0
        ? piece
        : (piece * Math.sin(half)) / half;
      const c: number = chord * Math.cos(from + half);
      const s: number = chord * Math.sin(from + half);
      points[offset + 3] = points[offset]! + c * gx + s * ax;
      points[offset + 4] = points[offset + 1]! + c * gy + s * ay;
      points[offset + 5] = points[offset + 2]! + c * gz + s * az;
      offset += 3;
      from = to;
    }
  }
}
