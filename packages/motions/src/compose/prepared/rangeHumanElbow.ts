/*
 * How far the angle between a two-bone chain's bones ranges while its end lies
 * between two distances from its root, radians (the law of cosines).
 */
export function rangeHumanElbow(
  first: number,
  second: number,
  near: number,
  far: number,
): number {
  const [opened, closed] = [far, near].map((length: number): number =>
    Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          (first * first + second * second - length * length) /
            (2 * first * second),
        ),
      ),
    ),
  );
  return opened! - closed!;
}
