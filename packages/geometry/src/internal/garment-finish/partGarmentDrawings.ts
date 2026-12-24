import { hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IGarmentDrawing } from "./IGarmentDrawing";

/**
 * Keep bent cloths on the side of each other on which their solved cloths lie.
 *
 * Bending moves two cloths by different ways, and more than the gap between them where their
 * faces are large. The flat faces of solved cloths do not cross. So a point and a face
 * that lie near each other there state the side and the distance: along the way between
 * them, bending may bring them no nearer than half of both thicknesses, or than they were.
 * A pair that is too near moves its bent points alone, each by its share. The solved points
 * stay. Unbent cloths meet every such demand at once, and to part a pair is to go the shortest way to
 * its demand. So each step brings the moves nearer to those of unbent cloths, by no less than a share of
 * what the pair lacked, and the rounds end at a common answer.
 *
 * @param cloths The cloths, each with the metres of its thickness.
 * @param tolerance Metres by which a pair may stay too near, beside the rounding of the moves.
 * @returns A function that moves the bent points of the placed cloths in place.
 */
export function partGarmentDrawings(
  cloths: readonly (Pick<IGarmentDrawing, "surface" | "solved"> & { readonly thickness: number })[],
  tolerance: number,
): (
  placed: readonly { readonly flat: Float64Array; readonly bent: Float64Array }[],
) => void {
  const starts: number[] = [];
  let count: number = 0;
  for (const { surface } of cloths) {
    starts.push(count);
    count += surface.count;
  }
  const faces: Uint32Array = Uint32Array.from(
    cloths.flatMap(({ surface: { points, indices } }, i) =>
      indices.map((vertex) => starts[i]! + points[vertex]!),
    ),
  );
  /** Half of the cloth at each point, and whether bending moves it. */
  const halves: Float64Array = new Float64Array(count);
  const free: Uint8Array = new Uint8Array(count);
  for (const [i, { surface, solved, thickness }] of cloths.entries()) {
    halves.fill(thickness / 2, starts[i]!, starts[i]! + surface.count);
    free.fill(1, starts[i]! + solved, starts[i]! + surface.count);
  }
  let buckets: number = 1;
  while (buckets < count) buckets *= 2;
  const heads: Int32Array = new Int32Array(buckets);
  const nexts: Int32Array = new Int32Array(count);
  const weights: Float64Array = new Float64Array(3);

  return (placed) => {
    const flat: Float64Array = new Float64Array(3 * count);
    const moved: Float64Array = new Float64Array(3 * count);
    for (const [i, one] of placed.entries()) {
      flat.set(one.flat, 3 * starts[i]!);
      for (let k: number = 0; k < one.flat.length; ++k)
        moved[3 * starts[i]! +
        k] = one.bent[k]! - one.flat[k]!;
    }
    // How far bending moves each point, and the farthest of all.
    const ways: Float64Array = new Float64Array(count);
    let farthest: number = 0;
    let thickest: number = 0;
    for (let v: number = 0; v < count; ++v) {
      ways[v] = hypotBinary64(moved[3 * v]!, moved[3 * v + 1]!, moved[3 * v + 2]!);
      farthest = Math.max(farthest, ways[v]!);
      thickest = Math.max(thickest, halves[v]!);
    }
    if (!farthest) return;
    let edge: number = 0;
    for (let i: number = 0; i < faces.length; i += 3) {
      const [a, b]: [number, number] = [3 * faces[i]!, 3 * faces[i + 1]!];
      edge +=
        hypotBinary64(flat[a]! - flat[b]!, flat[a + 1]! - flat[b + 1]!, flat[a + 2]! - flat[b + 2]!);
    }
    // Cells as wide as an average face, so that a face reads few of them.
    const cell: number = 3 * edge / faces.length;
    const bucket = (x: number, y: number, z: number): number =>
      (Math.imul(x, 73856093) ^
        Math.imul(y, 19349663) ^
        Math.imul(z, 83492791)) &
        (buckets -
        1);
    heads.fill(-1);
    for (let v: number = 0; v < count; ++v) {
      const at: number = bucket(
        Math.floor(flat[3 * v]! / cell),
        Math.floor(flat[3 * v + 1]! / cell),
        Math.floor(flat[3 * v + 2]! / cell),
      );
      nexts[v] = heads[at]!;
      heads[at] = v;
    }

    // Each pair: its point, its face, the shares of the corners, the way between them, and
    // the least that the moves must leave along it.
    const pairs: number[] = [];
    const terms: number[] = [];
    const box: Float64Array = new Float64Array(6);
    const cells: Int32Array = new Int32Array(6);
    for (let i: number = 0; i < faces.length; i += 3) {
      const [a, b, c]: [number, number, number] = [
        faces[i]!,
        faces[i + 1]!,
        faces[i + 2]!,
      ];
      const way: number = Math.max(ways[a]!, ways[b]!, ways[c]!);
      const reach: number = halves[a]! + thickest + way + farthest;
      for (let axis: number = 0; axis < 3; ++axis) {
        const [p, q, r]: [number, number, number] = [
          flat[3 * a + axis]!,
          flat[3 * b + axis]!,
          flat[3 * c + axis]!,
        ];
        box[axis] = Math.min(p, q, r);
        box[axis + 3] = Math.max(p, q, r);
        cells[axis] = Math.floor((box[axis]! - reach) / cell);
        cells[axis + 3] = Math.floor((box[axis + 3]! + reach) / cell);
      }
      for (let x: number = cells[0]!; x <= cells[3]!; ++x)
        for (let y: number = cells[1]!; y <= cells[4]!; ++y)
          for (let z: number = cells[2]!; z <= cells[5]!; ++z)
            for (let v: number = heads[bucket(x, y, z)]!; v >= 0; v = nexts[v]!) {
              if (v === a || v === b || v === c) continue;
              const [px, py, pz]: [number, number, number] = [
                flat[3 * v]!,
                flat[3 * v + 1]!,
                flat[3 * v + 2]!,
              ];
              const near: number = halves[a]! + halves[v]!;
              const far: number = near + way + ways[v]!;
              if (px < box[0]! - far || px > box[3]! + far || py < box[1]! - far || py > box[4]! + far ||
                pz < box[2]! - far || pz > box[5]! + far) continue;
              // Two cells may share a bucket. A point is read in its own cell alone.
              if (
                Math.floor(px / cell) !== x ||
                Math.floor(py / cell) !== y ||
                Math.floor(pz / cell) !== z
              )
                continue;
              const squared: number = closestPointOnTriangle(
                px,
                py,
                pz,
                flat[3 * a]!,
                flat[3 * a + 1]!,
                flat[3 * a + 2]!,
                flat[3 * b]!,
                flat[3 * b + 1]!,
                flat[3 * b + 2]!,
                flat[3 * c]!,
                flat[3 * c + 1]!,
                flat[3 * c + 2]!,
                weights,
              );
              if (squared >= far * far || !squared) continue;
              const distance: number = Math.sqrt(squared);
              const [u, w, t]: [number, number, number] = [
                weights[0]!,
                weights[1]!,
                weights[2]!,
              ];
              if (
                !free[v] &&
                !(u &&
                free[a]) &&
                !(w &&
                free[b]) &&
                !(t &&
                free[c])
              )
                continue;
              pairs.push(v, a, b, c);
              terms.push(
                u,
                w,
                t,
                (px - u * flat[3 * a]! - w * flat[3 * b]! - t * flat[3 * c]!) / distance,
                (py - u * flat[3 * a + 1]! - w * flat[3 * b + 1]! - t * flat[3 * c + 1]!) / distance,
                (pz - u * flat[3 * a + 2]! - w * flat[3 * b + 2]! - t * flat[3 * c + 2]!) / distance,
                Math.min(distance, near) - distance,
              );
            }
    }

    const enough: number = Math.max(tolerance, weldDistance(farthest + thickest));
    for (let most: number = Infinity; most > enough;) {
      most = 0;
      for (let i: number = 0, k: number = 0; i < pairs.length; i += 4, k += 7) {
        const [v, a, b, c]: [number, number, number, number] = [
          pairs[i]!,
          pairs[i + 1]!,
          pairs[i + 2]!,
          pairs[i + 3]!,
        ];
        const [u, w, t]: [number, number, number] = [
          terms[k]!,
          terms[k + 1]!,
          terms[k + 2]!,
        ];
        let lack: number = terms[k + 6]!;
        for (let axis: number = 0; axis < 3; ++axis)
          lack -=
            terms[k +
            3 +
            axis]! * (moved[3 * v +
            axis]! -
            u * moved[3 * a +
            axis]! -
            w * moved[3 * b +
            axis]! -
            t * moved[3 * c +
            axis]!);
        if (lack <= 0) continue;
        most = Math.max(most, lack);
        const [fv, fa, fb, fc]: [number, number, number, number] = [
          free[v]!,
          u * free[a]!,
          w * free[b]!,
          t * free[c]!,
        ];
        const push: number = lack / (fv + fa * u + fb * w + fc * t);
        for (let axis: number = 0; axis < 3; ++axis) {
          const step: number = push * terms[k + 3 + axis]!;
          moved[3 * v + axis]! += fv * step;
          moved[3 * a + axis]! -= fa * step;
          moved[3 * b + axis]! -= fb * step;
          moved[3 * c + axis]! -= fc * step;
        }
      }
    }
    for (const [i, one] of placed.entries())
      for (let k: number = 0; k < one.bent.length; ++k)
        one.bent[k] = one.flat[k]! + moved[3 * starts[i]! +
        k]!;
  };
}
