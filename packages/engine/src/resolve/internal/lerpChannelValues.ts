/*
 * Interpolate admitted channel arrays of equal width without mutating them.
 */
export function lerpChannelValues(
  a: number[],
  b: number[],
  t: number,
): number[] {
  return a.map((start: number, index: number): number => {
    const end: number = b[index]!;
    const difference: number = end - start;
    if (canBlendDifference(start, end, difference))
      return start + difference * t;

    // The representable endpoints have opposite signs and their difference
    // overflowed. Weight them before adding so the overflow never enters the
    // convex blend.
    return (1 - t) * start + t * end;
  });
}

export namespace lerpChannelValues {
  /* Prepare the linear blend between fixed keyframe channels. */
  export function prepareLerpChannelValues(
    a: number[],
    b: number[],
  ): (u: number) => number[] {
    const components: ((u: number) => number)[] = a.map((start, index) => {
      const end: number = b[index]!;
      const difference: number = end - start;
      return canBlendDifference(start, end, difference)
        ? (u) => start + difference * u
        : (u) => (1 - u) * start + u * end;
    });
    return (u) => components.map((read) => read(u));
  }
}

function canBlendDifference(start: number, end: number, difference: number): boolean {
  return Math.abs(difference) !== Infinity ||
    Math.abs(start) === Infinity ||
    Math.abs(end) === Infinity;
}
