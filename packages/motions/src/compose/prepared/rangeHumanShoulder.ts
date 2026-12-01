/*
 * How far the angle between a two-bone chain's first bone and its line to the
 * end ranges while that line's length lies between two lengths, radians (the
 * law of cosines). It is greatest, where the first bone is the longer, at the
 * length whose end makes a right angle with the second bone.
 */
export function rangeHumanShoulder(
  first: number,
  second: number,
  near: number,
  far: number,
): number {
  const angles: number[] = [near, far].map((length: number): number =>
    Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          (first * first + length * length - second * second) /
            (2 * first * length),
        ),
      ),
    ),
  );
  const square: number = first * first - second * second;
  if (square > 0 && near * near < square && square < far * far)
    angles.push(Math.asin(second / first));
  return Math.max(...angles) - Math.min(...angles);
}
