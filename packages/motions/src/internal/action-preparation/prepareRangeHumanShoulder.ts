/**
 * How far the angle between a two-bone chain's first bone and its line to the
 * end ranges while that line's length lies between two lengths, radians (the
 * law of cosines). It is greatest, where the first bone is the longer, at the
 * length whose end makes a right angle with the second bone.
 */
export function prepareRangeHumanShoulder(
  first: number,
  second: number,
): (near: number, far: number) => number {
  const square: number = first * first - second * second;
  const greatest: number = Math.asin(second / first);
  function turned(length: number): number {
    return Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          (first * first + length * length - second * second) /
            (2 * first * length),
        ),
      ),
    );
  }
  return (near: number, far: number): number => {
    const angles: number[] = [turned(near), turned(far)];
    if (square > 0 && near * near < square && square < far * far)
      angles.push(greatest);
    return Math.max(...angles) - Math.min(...angles);
  };
}
