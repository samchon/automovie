/**
 * Cut a guide at a length measured along it from the root.
 *
 * @param points Points from root to tip, three numbers each, metres.
 * @param length Length to keep, metres.
 * @returns The guide up to its cut end, or null when it is shorter.
 */
export function cutHumanHair(
  points: readonly number[],
  length: number,
): number[] | null {
  let kept: number = 0;
  for (let at: number = 3; at < points.length; at += 3) {
    const step: number[] = [0, 1, 2].map(
      (axis: number): number => points[at + axis]! - points[at + axis - 3]!,
    );
    const extent: number = Math.hypot(...step);
    if (extent > 0 && kept + extent >= length)
      return [
        ...points.slice(0, at),
        ...step.map((value: number, axis: number): number =>
          points[at + axis - 3]! + value * (length - kept) / extent),
      ];
    kept += extent;
  }
  return null;
}
