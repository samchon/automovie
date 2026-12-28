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
  const [low, high] = [bounds.subarray(0, 3), bounds.subarray(3, 6)];
  const [x, y, z] = [high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!];
  let far: number = 0;
  for (let a: number = 0; a < 3; ++a) far = Math.max(far, Math.abs(low[a]!), Math.abs(high[a]!));
  // A flat or tiny body still leaves room for a step that its coordinates can hold.
  const span: number = Math.max(x, y, z, 16 * Number.EPSILON * far, Number.MIN_VALUE * 64);
  return {
    x: high[0]! + span + 0.13 * (x + span),
    y: low[1]! + 0.37 * (y + span),
    z: low[2]! + 0.29 * (z + span),
    turns: 0,
  };
}
