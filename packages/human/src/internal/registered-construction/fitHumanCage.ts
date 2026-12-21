import { AutoMovieGeometryPlanarGeometry, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

import { humanTrunkTapesHull } from "../trunk/trunk-tapes/humanTrunkTapesHull";
import type { IHumanCage } from "./IHumanCage";
import { applyHumanCageTable } from "./applyHumanCageTable";
import { cutHumanCageTape } from "./cutHumanCageTape";
import { shapeHumanCageHip } from "./shapeHumanCageHip";

// Scale about the source frame, independently of its anatomical pivot.
// A transverse homothety scales both polygon length and taut tape by
// exactly its factor. Re-evaluate after each simultaneous correction:
// adjacent stations contribute to the same Catmull-Clark limit masks.
export function fitHumanCage(cage: IHumanCage, table: IAutoMovieSubdivisionStencilTable): Float64Array {
  const controls: number[] = cage.vertices.flatMap((v) => v.point);
  if (cage.hip) shapeHumanCageHip(cage.hip, controls);
  const result: Float64Array = new Float64Array(3 * table.refinedVertexCount);
  applyHumanCageTable(table, controls, result);
  if (!cage.tapes.size) return result;
  const selected: Set<number> = new Set();
  const read: Map<string, () => [number, number][]> = new Map();
  for (const [name, { frame, horizontal }] of cage.tapes) {
    if (horizontal) {
      read.set(name, cutHumanCageTape(cage, table, result, frame.origin[1], selected));
      continue;
    }
    const loop: Int32Array = table.semanticLoops[name]!;
    for (const id of loop) selected.add(id);
    read.set(name, () => Array.from(loop, (i): [number, number] => {
      const delta: AutoMovieVector3Tuple = [
        result[3 * i]! - frame.origin[0], result[3 * i + 1]! - frame.origin[1], result[3 * i + 2]! - frame.origin[2],
      ];
      return [V.dot(delta, frame.u), V.dot(delta, frame.v)];
    }));
  }
  let edited: boolean = false;
  for (const tape of [false, true]) {
    // Geometry's holdSurfaceGirths preparation budget. #5387 specifies
    // the absolute garment tape tolerance in mm. Failure to converge
    // here reports the residual, never geometric infeasibility.
    for (let iteration = 0; ; ++iteration) {
      let worst: number = 0;
      let site: string = "";
      for (const [name, { controls: ids, frame, target, influence }] of cage.tapes) {
        const points: [number, number][] = read.get(name)!();
        let measure: number = 0;
        if (tape) measure = humanTrunkTapesHull(points);
        else
          for (let i = 0; i < points.length; ++i) {
            const a = points[i]!;
            const b = points[(i + 1) % points.length]!;
            measure += Math.hypot(b[0] - a[0], b[1] - a[1]);
          }
        if (!(measure > 0 && target > 0)) throw new RangeError(`Collapsed ${name} tape`);
        const error: number = Math.abs(measure - target);
        if (error <= 1) continue;
        if (error > worst) {
          worst = error;
          site = name;
        }
        const change: number = target / measure - 1;
        for (const id of ids) {
          const delta: AutoMovieVector3Tuple = [
            controls[3 * id]! - frame.origin[0], controls[3 * id + 1]! - frame.origin[1],
            controls[3 * id + 2]! - frame.origin[2],
          ];
          const amount: number = change * (influence?.get(id) ?? 1);
          const u: number = amount * V.dot(frame.u, delta);
          const v: number = amount * V.dot(frame.v, delta);
          for (let k = 0; k < 3; ++k)
            controls[3 * id + k] = controls[3 * id + k]! + u * frame.u[k]! + v * frame.v[k]!;
        }
      }
      if (!worst) break;
      if (iteration === 24) throw new RangeError(`Unresolved ${site} tape residual ${worst} mm`);
      edited = true;
      if (cage.hip) shapeHumanCageHip(cage.hip, controls);
      // Both thigh and seat scales change during fitting. Reconstruct
      // their common meridians and the half-row from the current rims.
      // Keep the cut heights fixed so the cached intersections stay valid.
      if (cage.spans)
        for (const [id, row] of cage.spans)
          for (const axis of [0, 2]) {
            let value = 0;
            for (const [source, weight] of row)
              value += controls[3 * source + axis]! * weight;
            controls[3 * id + axis] = value;
          }
      applyHumanCageTable(table, controls, result, selected);
    }
  }
  for (const [name, section] of read)
    if (!AutoMovieGeometryPlanarGeometry.polygonIsSimple(
      section().map(([x, y]) => ({ x: x / 1000, y: y / 1000 })),
    )) throw new RangeError(`Crossed ${name} tape`);
  if (edited) applyHumanCageTable(table, controls, result);
  return result;
}
