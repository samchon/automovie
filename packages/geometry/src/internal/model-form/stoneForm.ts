import type { IAutoMovieModelShapeStone, IAutoMovieVector3 } from "@automovie/interface";

import { createRandom } from "../counter-random/createRandom";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";

/**
 * Clip the bottom pole off a unit icosahedron, with one seeded azimuth in
 * each sector of its two pentagons. Keep the footprint coplanar throughout.
 * The tessellation is a drawing choice, not an estimate of rock dimensions.
 *
 * Three.js 7817146e973c src/geometries/IcosahedronGeometry.js:26-41 and
 * test/unit/src/geometries/IcosahedronGeometry.tests.js:19-21,57-59.
 */
export function stoneForm({ seed, diameter }: IAutoMovieModelShapeStone): IModelForm {
  if (!/^[0-9a-fA-F]{16}$/.test(seed) || !(diameter > 0 && Number.isFinite(diameter)))
    throw new RangeError("A stone needs a positive diameter and a sixteen-digit hexadecimal seed");
  const random = createRandom(seed);
  const points: IAutoMovieVector3[] = [];
  // Unit icosahedron with a vertical polar axis has ring heights ±1/√5
  // and ring radius 2/√5. Each sample stays in its own half-step.
  const step: number = Math.PI / 5;
  const radius: number = 2 / Math.sqrt(5);
  for (let i = 0; i < 10; ++i) {
    const angle: number = step * (i + random.float(i));
    points.push({ x: radius * Math.cos(angle), y: (i % 2) * radius, z: radius * Math.sin(angle) });
  }
  points.push({ x: 0, y: 1 + radius / 2, z: 0 });
  let square: number = 0;
  let dx: number = 0;
  let dz: number = 0;
  for (let i = 1; i < points.length; ++i) {
    for (let j = 0; j < i; ++j) {
      const x: number = points[i]!.x - points[j]!.x;
      const z: number = points[i]!.z - points[j]!.z;
      const d: number = x * x + z * z;
      if (d > square) { square = d; dx = x; dz = z; }
    }
  }
  // Orthogonal projection on the diameter and its perpendicular. Opposite
  // endpoints on the ring have symmetric projections on the diameter.
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const p of points) {
    const x: number = (p.x * dx + p.z * dz) / square;
    p.z = (p.z * dx - p.x * dz) / square;
    p.x = x;
    low = Math.min(low, p.z);
    high = Math.max(high, p.z);
  }
  const center: number = (low + high) / 2;
  const height: number = diameter / Math.sqrt(square);
  for (const p of points) {
    p.x *= diameter;
    p.y *= height;
    p.z = (p.z - center) * diameter;
  }
  return convexForm(points);
}
