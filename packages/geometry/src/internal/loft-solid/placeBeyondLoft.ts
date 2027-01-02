import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";

/**
 * A place outside a solid, from which its winding is counted by the crossings of one line
 * instead of the sum of all solid angles.
 *
 * It lies aside of the middle by uneven shares, so that a line from there runs through no
 * edge of an even body.
 */
export function placeBeyondLoft(
  { bounds }: Pick<ILoftSolid, "bounds">,
): NonNullable<ILoftComposition.IPart["middle"]> {
  const lx: number = bounds[0]!;
  const ly: number = bounds[1]!;
  const lz: number = bounds[2]!;
  const hx: number = bounds[3]!;
  const hy: number = bounds[4]!;
  const hz: number = bounds[5]!;
  const x: number = hx - lx;
  const y: number = hy - ly;
  const z: number = hz - lz;
  const far: number = Math.max(
    Math.abs(lx), Math.abs(hx),
    Math.abs(ly), Math.abs(hy),
    Math.abs(lz), Math.abs(hz),
  );
  // A flat or tiny body still leaves room for a step that its coordinates can hold.
  const span: number = Math.max(x, y, z, 16 * Number.EPSILON * far, Number.MIN_VALUE * 64);
  return {
    x: hx + span + 0.13 * (x + span),
    y: ly + 0.37 * (y + span),
    z: lz + 0.29 * (z + span),
    turns: 0,
  };
}
