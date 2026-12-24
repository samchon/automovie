import { outlineDistance } from "./outlineDistance";

/**
 * Whether a line of points lies wholly in the area of an outline, both in one plane.
 *
 * An edge can leave the area only where it meets the line of a wall. So it is inside when
 * the middle of each part between two such places is. An area without a hole that holds
 * the whole outline of another one holds all of it.
 */
export function insideOutline(
  line: readonly Point[],
  closed: boolean,
  outline: readonly Point[],
): boolean {
  return line.slice(closed ? 0 : 1).every(([bx, bz], index) => {
    const [ax, az]: Point = line[closed ? (index + line.length - 1) % line.length : index]!;
    const dx: number = bx - ax, dz: number = bz - az;
    const shares: number[] = [0, 1];
    for (const [corner, [px, pz]] of outline.entries()) {
      const [qx, qz]: Point = outline[(corner + 1) % outline.length]!;
      const across: number = dx * (qz - pz) - dz * (qx - px);
      if (across === 0) continue;
      const share: number = ((px - ax) * (qz - pz) - (pz - az) * (qx - px)) / across;
      if (share > 0 && share < 1) shares.push(share);
    }
    shares.sort((a, b) => a - b);
    return shares.slice(1).every((share, at) => {
      const middle: number = (shares[at]! + share) / 2;
      return outlineDistance([ax + middle * dx, az + middle * dz], outline) === 0;
    });
  });
}

type Point = readonly [number, number];
