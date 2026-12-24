import type { IAutoMovieTessellation } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { circleDirections } from "./circleDirections";

export function cylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments: number,
): IAutoMovieTessellation {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfH: number = height / 2;
  // Side ring (top then bottom). The outward normal follows the SLANT (#1143):
  // the profile line (radiusTop, +h/2) → (radiusBottom, −h/2) has the outward
  // perpendicular (height, radiusBottom − radiusTop) in the (radial, y) plane,
  // which degenerates to the horizontal ring normal at equal radii.
  const slant: number = hypotBinary64(height, radiusBottom - radiusTop);
  const nRadial: number = height / slant;
  const nY: number = (radiusBottom - radiusTop) / slant;
  const directions = circleDirections(segments);
  for (const [cos, sin] of directions) {
    const nx: number = cos * nRadial;
    const nz: number = sin * nRadial;
    positions.push(cos * radiusTop, halfH, sin * radiusTop);
    normals.push(nx, nY, nz);
    positions.push(cos * radiusBottom, -halfH, sin * radiusBottom);
    normals.push(nx, nY, nz);
  }
  // counter-clockwise from outside, matching the sphere lattice (#1053)
  for (let s: number = 0; s < segments; ++s) {
    const a: number = s * 2;
    if (radiusTop > 0) indices.push(a, a + 2, a + 1);
    if (radiusBottom > 0) indices.push(a + 2, a + 3, a + 1);
  }
  // Cap disks close the solid (#1143): a fan per non-degenerate end, flat ±Y
  // normals, wound counter-clockwise seen from outside like everything else.
  // Without them the tube is open and a top-down framing sees through the prop.
  function cap(radius: number, y: number, up: 1 | -1): void {
    if (radius <= 0) return; // a cone's apex end is a point, not a disk
    const center: number = positions.length / 3;
    positions.push(0, y, 0);
    normals.push(0, up, 0);
    for (const [cos, sin] of directions) {
      positions.push(cos * radius, y, sin * radius);
      normals.push(0, up, 0);
    }
    for (let s: number = 0; s < segments; ++s) {
      const a: number = center + 1 + s;
      if (up === 1) indices.push(center, a + 1, a);
      else indices.push(center, a, a + 1);
    }
  }
  cap(radiusTop, halfH, 1);
  cap(radiusBottom, -halfH, -1);
  return { positions, normals, indices };
}
