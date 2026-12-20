import type { IInterval } from "./IInterval";
import type { ILine } from "./ILine";
import { builtSpaceContainmentSlack } from "./builtSpaceContainmentSlack";

/**
 * Whether another cell bounds a covered part of a line with a plane of its own
 * through that part, facing the same way, so the part stays on the boundary.
 */
export function sharesFacing(
  line: ILine,
  part: IInterval,
  lines: readonly ILine[],
): boolean {
  return lines.some(
    (other: ILine): boolean =>
      other.a * line.a + other.b * line.b > 0 &&
      [part.lo, part.hi].every(
        (s: number): boolean =>
          Math.abs(
            other.a * (line.x0 + s * line.dx) +
              other.b * (line.z0 + s * line.dz) -
              other.e,
          ) <= builtSpaceContainmentSlack,
      ),
  );
}
