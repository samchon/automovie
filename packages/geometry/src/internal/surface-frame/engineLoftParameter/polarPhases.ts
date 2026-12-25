import { atan2Binary64 } from "../../binary64/binary64Operations";

/** Read unwrapped polar angles about the axis point. */
export function polarPhases(
  polygon: readonly (readonly [number, number])[],
  axis: readonly [number, number],
): number[] {
  const out: number[] = [];
  let previous: number | undefined;

  for (const p of polygon) {
    let angle: number = atan2Binary64(p[1] - axis[1], p[0] - axis[0]);

    // The first vertex starts in [0, 2pi); each later vertex is unwrapped
    // to the branch nearest its predecessor, so the sequence is continuous.
    if (previous === undefined) {
      if (angle < 0) angle += 2 * Math.PI;
    } else {
      while (angle < previous - Math.PI) angle += 2 * Math.PI;
      while (angle > previous + Math.PI) angle -= 2 * Math.PI;
    }

    out.push(angle);
    previous = angle;
  }
  return out;
}
