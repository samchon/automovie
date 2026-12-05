/**
 * How far the angle between a two-bone chain's bones ranges while its end lies
 * between two distances from its root, radians (the law of cosines).
 */
export function prepareRangeHumanElbow(
  first: number,
  second: number,
): (near: number, far: number) => number {
  const squares: number = first * first + second * second;
  const product: number = 2 * first * second;
  function bent(length: number): number {
    return Math.acos(
      Math.min(1, Math.max(-1, (squares - length * length) / product)),
    );
  }
  return (near: number, far: number): number => bent(far) - bent(near);
}
