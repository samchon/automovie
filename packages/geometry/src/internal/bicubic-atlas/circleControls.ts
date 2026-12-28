import { writeSineCosine } from "../binary64/binary64Operations";

/**
 * Ring of `12 * arcs` cubic controls of the unit circle, clockwise from +X
 * through -Z. The three other quarters are exact turns of the first, so the four
 * axis points are exact.
 */
export function circleControls(
  arcs: number,
  handle: number,
): [number, number][] {
  const quarterLength: number = 3 * arcs;
  const ring: [number, number][] = new Array<[number, number]>(4 * quarterLength);
  const trig: Float64Array = new Float64Array(2);
  let x: number = 1;
  let z: number = 0;
  for (let arc: number = 0; arc < arcs; ++arc) {
    let nextX: number;
    let nextZ: number;
    if (arc + 1 === arcs) {
      nextX = 0;
      nextZ = -1;
    } else {
      writeSineCosine(((arc + 1) / arcs) * (Math.PI / 2), trig, 0);
      nextX = trig[1]!;
      nextZ = -trig[0]!;
    }
    const base: number = 3 * arc;
    // The tangent at (x, z) is (z, -x).
    ring[base] = [x, z];
    ring[base + 1] = [x + handle * z, z - handle * x];
    ring[base + 2] = [nextX - handle * nextZ, nextZ + handle * nextX];
    x = nextX;
    z = nextZ;
  }
  for (let turn: number = 1; turn < 4; ++turn) {
    const prevBase: number = (turn - 1) * quarterLength;
    const dstBase: number = turn * quarterLength;
    for (let i: number = 0; i < quarterLength; ++i) {
      const prev: [number, number] = ring[prevBase + i]!;
      ring[dstBase + i] = [prev[1], -prev[0]];
    }
  }
  return ring;
}
