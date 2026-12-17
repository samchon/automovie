import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCoreGarmentCoverage as Coverage } from "../../garment/AutoMovieCoreGarmentCoverage";
import { readGarmentBank } from "../garment-contact/readGarmentBank";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { prepareIndexedClothSweptTree } from "../soft-body-contact/prepareIndexedClothSweptTree";
import { checkGarmentStandoff } from "./checkGarmentStandoff";
import { measureGarmentOpenings } from "./measureGarmentOpenings";

/** Query each required triangular prism against the sewn sheet's physical faces. */
export function measureGarmentCoverage(
  request: Coverage.IRequest,
  stack?: { prior?: Map<number, number[][][]>; current: Map<number, number[][][]> },
): IAutoMovieResult<Coverage.IReport, IAutoMovieGeometryError, null> {
  const { wearer, topology, positions, faces, minimum, maximum, budget } = request;
  const errors: IAutoMovieGeometryError[] = [];
  function reject(path: string, reason: string): void {
    errors.push(...refuseGeometry("mesh", reason, { path }).errors);
  }
  if (!(minimum >= 0 && maximum >= minimum && Number.isFinite(maximum)))
    reject("minimum", "Order the finite nonnegative standoff bounds.");
  if (!(Number.isSafeInteger(budget) && budget > 0)) reject("budget", "Expected a positive fragment budget.");
  const refinements = request.refinements ?? 0;
  if (!(Number.isSafeInteger(refinements) && refinements >= 0))
    reject("refinements", "Expected a nonnegative subdivision budget.");
  if (!faces.length || new Set(faces).size !== faces.length)
    reject("faces", "Supply distinct skin triangles for a nonempty patch.");
  if (positions.length !== 3 * topology.masses.length)
    reject("positions", "Supply one position per sewn particle.");
  if (topology.panels.length !== topology.particles.length ||
      topology.indices.some((i) => !topology.panels[i]))
    reject("topology.panels", "Name each chart corner's panel.");
  const cloth = readGarmentBank({
    start: positions, end: positions, deviation: 0,
    indices: topology.indices.map((i: number): number => topology.particles[i]!),
  }, "topology", 0, false, reject);
  const skin = readGarmentBank({
    start: wearer.positions, end: wearer.positions, deviation: 0, indices: wearer.indices,
  }, "wearer", 0, true, reject);
  for (const face of faces)
    if (!(Number.isSafeInteger(face) && face >= 0 && face < wearer.indices.length / 3))
      reject("faces", "Expected a skin triangle ordinal.");
  if (errors.length) return { success: false, value: null, errors };
  const panels = request.panels && new Set(request.panels);
  const count: number = topology.masses.length;
  const position: Float64Array = new Float64Array(positions.length + 9);
  position.set(positions);
  const predicted: Float64Array = position.slice();
  const query = prepareIndexedClothSweptTree(cloth.faces, 128 * Number.EPSILON *
    Math.max(skin.scale, cloth.scale, maximum))()({ position, predicted, inverseMass: new Float64Array(0) });
  const prism = [count, count + 1, count + 2];
  // The farthest possible intersection is bounded by the two coordinate
  // boxes. An inner fold can lie beyond even the outer layer's maximum.
  const depth = stack ? Math.sqrt(3) * (skin.scale + cloth.scale) : maximum;
  const gaps: { face: number; uncovered: number; unresolved: number; width: number }[] = [];
  let required: number = 0;
  let uncovered: number = 0;
  let unresolved: number = 0;
  let first: number | null = null;
  const xyz = wearer.positions;
  for (const face of faces) {
    const a: number = 3 * wearer.indices[3*face]!;
    const b: number = 3 * wearer.indices[3*face+1]!;
    const c: number = 3 * wearer.indices[3*face+2]!;
    const x: number = xyz[b]! - xyz[a]!;
    const y: number = xyz[b+1]! - xyz[a+1]!;
    const z: number = xyz[b+2]! - xyz[a+2]!;
    const u: number = xyz[c]! - xyz[a]!;
    const v: number = xyz[c+1]! - xyz[a+1]!;
    const w: number = xyz[c+2]! - xyz[a+2]!;
    const length: number = Math.hypot(x, y, z);
    const normal: number[] = [y*w-z*v, z*u-x*w, x*v-y*u];
    const area: number = Math.hypot(...normal);
    if (!(area > 0 && Number.isFinite(area)))
      return refuseGeometry("measurement", "A required skin face has no measurable area.", { path: "faces", value: face });
    required += area / 2;
    for (let k: number = 0; k < 3; ++k) {
      normal[k]! /= area;
      for (let j: number = 0; j < 3; ++j) {
        const t: number = positions.length + 3*j + k;
        const base: number = xyz[3*wearer.indices[3*face+j]! + k]!;
        position[t] = base + (stack ? 0 : minimum) * normal[k]!;
        predicted[t] = base + depth * normal[k]!;
      }
    }
    const [nx, ny, nz] = normal as [number, number, number];
    const tx: number = (ny*z-nz*y) / length;
    const ty: number = (nz*x-nx*z) / length;
    const tz: number = (nx*y-ny*x) / length;
    const patch = [[0, 0], [length, 0], [(x*u+y*v+z*w) / length, area / length]];
    const projections: number[][][] = [];
    const retained: number[][][] = [];
    let outside: number | null = null;
    query(prism, 0, (i: number): void => {
      const intended = !panels || [0, 1, 2].every((k) => panels.has(topology.panels[topology.indices[3*i+k]!]!));
      if (!intended && !stack) return;
      const panel = cloth.faces[i]!.map((j: number): number[] => {
        const dx: number = positions[3*j]! - xyz[a]!;
        const dy: number = positions[3*j+1]! - xyz[a+1]!;
        const dz: number = positions[3*j+2]! - xyz[a+2]!;
        return [(dx*x+dy*y+dz*z) / length, dx*tx+dy*ty+dz*tz, dx*nx+dy*ny+dz*nz];
      });
      if (stack && !checkGarmentStandoff(patch, panel, stack.prior?.get(face), retained)) outside ??= i;
      if (intended) projections.push(panel);
    });
    if (outside !== null)
      return refuseGeometry("measurement", "Layer order failed or is unresolved on a shared outward ray.",
        { path: "positions", value: { face, panelFace: outside } });
    stack?.current.set(face, retained);
    const result = measureGarmentOpenings(patch, projections, minimum, maximum, budget, refinements);
    if (result.uncovered || result.unresolved) {
      first ??= face;
      gaps.push({ face, ...result });
    }
    uncovered += result.uncovered;
    unresolved += result.unresolved;
  }
  return { success: true, value: { required, uncovered, unresolved, first, gaps } };
}
