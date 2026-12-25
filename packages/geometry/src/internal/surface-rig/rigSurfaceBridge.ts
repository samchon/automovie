import type { IAutoMovieSurfaceNetwork } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IAutoMovieRigSurfaceBridge } from "../../geometry/surface/IAutoMovieRigSurfaceBridge";
import type { IAutoMovieSurfaceSample } from "../../geometry/surface/IAutoMovieSurfaceSample";
import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { locateSpan } from "../sorted-search/locateSpan";

/** Bind an in-place cubic-Hermite bridge interior writer. */
export function rigSurfaceBridge(
  props: IAutoMovieRigSurfaceBridge.IProps,
): (targets: Float64Array) => void {
  const { rows, tension, interior, probes } = props;
  const n: number = props.from.length;
  const ia: Int32Array = Int32Array.from(props.fromIndex);
  const ib: Int32Array = Int32Array.from(props.toIndex);
  const arcA: Float64Array = new Float64Array(n + 1);
  const arcB: Float64Array = new Float64Array(n + 1);
  // Hermite weights h00, h10, h01, h11 of each interior row
  const basis: Float64Array = new Float64Array(4 * rows);
  for (let j: number = 1; j < rows; ++j)
    basis.set(cubicHermiteBasis(j / rows, 0), 4 * j);
  // directions at the two loop points, a chord's ends and a base vector in turn
  const scratch: Float64Array = new Float64Array(15);

  function arcs(
    targets: Float64Array,
    index: Int32Array,
    arc: Float64Array,
  ): void {
    arc[0] = 0;
    for (let k: number = 1; k <= n; ++k) {
      const a: number = 3 * index[k % n]!;
      const b: number = 3 * index[k - 1]!;
      arc[k] =
        arc[k - 1]! +
        hypotBinary64(
          targets[a]! - targets[b]!,
          targets[a + 1]! - targets[b + 1]!,
          targets[a + 2]! - targets[b + 2]!,
        );
    }
  }
  // the loop's point at a distance along it, closed, written at scratch[at]
  function along(
    targets: Float64Array,
    index: Int32Array,
    arc: Float64Array,
    distance: number,
    at: number,
  ): void {
    const total: number = arc[n]!;
    const d: number = positiveModulo(distance, total);
    const k: number = locateSpan(arc, d);
    const span: number = arc[k + 1]! - arc[k]!;
    const w: number = span > 0 ? (d - arc[k]!) / span : 0;
    const a: number = 3 * index[k]!;
    const b: number = 3 * index[(k + 1) % n]!;
    for (let c: number = 0; c < 3; ++c)
      scratch[at + c] =
        targets[a + c]! + (targets[b + c]! - targets[a + c]!) * w;
  }
  // the unit direction a column leaves or reaches loop point k along, written at scratch[at]
  function direction(
    targets: Float64Array,
    loop: IAutoMovieSurfaceSample[],
    index: Int32Array,
    arc: Float64Array,
    probe: number,
    k: number,
    reach: number,
    rule: IAutoMovieSurfaceNetwork.ILoop["tangent"],
    at: number,
  ): void {
    const point: IAutoMovieSurfaceSample = loop[k]!;
    if (point.sweep !== null) {
      const p: Float64Array = point.sweep.rig.probes;
      const o: number = 6 * probe;
      if (rule === "forward" || rule === "backward") {
        const size: number =
          hypotBinary64(p[o + 3]!, p[o + 4]!, p[o + 5]!) *
          (rule === "forward" ? 1 : -1);
        for (let c: number = 0; c < 3; ++c)
          scratch[at + c] = p[o + 3 + c]! / size;
      } else
        for (let c: number = 0; c < 3; ++c)
          scratch[at + c] = p[o + c]! * (rule === "inward" ? -1 : 1);
    } else if (rule === "across")
      point.curve!.rig.normal(point.curve!.t, scratch, at);
    else point.curve!.rig.direction(scratch, at);
    if (rule !== "across") return;
    const before: number =
      arc[k]! - arc[(k + n - 1) % n]! + (k === 0 ? arc[n]! : 0);
    const step: number = Math.max(reach, arc[k + 1]! - arc[k]!, before);
    along(targets, index, arc, arc[k]! + step, 6);
    along(targets, index, arc, arc[k]! - step, 9);
    const cx: number = scratch[6]! - scratch[9]!;
    const cy: number = scratch[7]! - scratch[10]!;
    const cz: number = scratch[8]! - scratch[11]!;
    const nx: number = scratch[at]!;
    const ny: number = scratch[at + 1]!;
    const nz: number = scratch[at + 2]!;
    const x: number = ny * cz - nz * cy;
    const y: number = nz * cx - nx * cz;
    const z: number = nx * cy - ny * cx;
    const size: number = hypotBinary64(x, y, z);
    scratch[at] = x / size;
    scratch[at + 1] = y / size;
    scratch[at + 2] = z / size;
  }
  return (targets: Float64Array): void => {
    const { fromRule, toRule } = props;
    if (fromRule === "across") arcs(targets, ia, arcA);
    if (toRule === "across") arcs(targets, ib, arcB);
    for (let k: number = 0; k < n; ++k) {
      const a: number = 3 * ia[k]!;
      const b: number = 3 * ib[k]!;
      const m: number =
        tension *
        hypotBinary64(
          targets[b]! - targets[a]!,
          targets[b + 1]! - targets[a + 1]!,
          targets[b + 2]! - targets[a + 2]!,
        );
      const reach: number = m / rows;
      direction(
        targets,
        props.from,
        ia,
        arcA,
        probes[k]!,
        k,
        reach,
        fromRule,
        0,
      );
      direction(
        targets,
        props.to,
        ib,
        arcB,
        probes[n + k]!,
        k,
        reach,
        toRule,
        3,
      );
      for (let j: number = 1; j < rows; ++j) {
        const o: number = 3 * interior[k * (rows - 1) + j - 1]!;
        const h: number = 4 * j;
        for (let c: number = 0; c < 3; ++c)
          targets[o + c] =
            targets[a + c]! * basis[h]! +
            scratch[c]! * m * basis[h + 1]! +
            (targets[b + c]! * basis[h + 2]! +
              scratch[3 + c]! * m * basis[h + 3]!);
      }
    }
  };
}
