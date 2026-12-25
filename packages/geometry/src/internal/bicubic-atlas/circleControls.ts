import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/**
 * Ring of `12 * arcs` cubic controls of the unit circle, clockwise from +X
 * through -Z. The three other quarters are exact turns of the first, so the four
 * axis points are exact.
 */
export function circleControls(
  arcs: number,
  handle: number,
): [number, number][] {
  const quarter: [number, number][] = [];
  for (let arc: number = 0; arc < arcs; ++arc) {
    const [x, z]: [number, number] = circlePoint(arc / arcs);
    const [nextX, nextZ]: [number, number] = circlePoint((arc + 1) / arcs);
    // The tangent at (x, z) is (z, -x).
    quarter.push(
      [x, z],
      [x + handle * z, z - handle * x],
      [nextX - handle * nextZ, nextZ + handle * nextX],
    );
  }
  const ring: [number, number][] = [...quarter];
  for (let turn: number = 1; turn < 4; ++turn)
    for (const [x, z] of ring.slice(-quarter.length)) ring.push([z, -x]);
  return ring;
}

/** Point at a share of the first quarter, whose ends are exact. */
function circlePoint(share: number): [number, number] {
  if (share === 0) return [1, 0];
  if (share === 1) return [0, -1];
  const angle: number = (share * Math.PI) / 2;
  return [AutoMovieGeometryMath.cos(angle), -AutoMovieGeometryMath.sin(angle)];
}
