/**
 * The quintic Hermite basis of a minimum-jerk segment (Flash and Hogan 1985, J.
 * Neurosci. 5(7):1688): the quintic that meets both ends' position, velocity
 * and acceleration, `p0 H0 + h v0 H1 + h² a0 H2 + p1 H3 + h v1 H4 + h² a1 H5`
 * over a segment of `h` seconds at `u`, or its first or second derivative in
 * `u`.
 */
export function prepareHumanArmKnotBasis(
  order: 0 | 1 | 2,
): (
  u: number,
) => number[] {
  if (order === 0)
    return (u: number): number[] => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    const u4: number = u3 * u;
    const u5: number = u4 * u;
    return [
      1 - 10 * u3 + 15 * u4 - 6 * u5,
      u - 6 * u3 + 8 * u4 - 3 * u5,
      0.5 * u2 - 1.5 * u3 + 1.5 * u4 - 0.5 * u5,
      10 * u3 - 15 * u4 + 6 * u5,
      -4 * u3 + 7 * u4 - 3 * u5,
      0.5 * u3 - u4 + 0.5 * u5,
    ];
  };
  if (order === 1)
    return (u: number): number[] => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    const u4: number = u3 * u;
    return [
      -30 * u2 + 60 * u3 - 30 * u4,
      1 - 18 * u2 + 32 * u3 - 15 * u4,
      u - 4.5 * u2 + 6 * u3 - 2.5 * u4,
      30 * u2 - 60 * u3 + 30 * u4,
      -12 * u2 + 28 * u3 - 15 * u4,
      1.5 * u2 - 4 * u3 + 2.5 * u4,
    ];
  };
  return (u: number): number[] => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    return [
      -60 * u + 180 * u2 - 120 * u3,
      -36 * u + 96 * u2 - 60 * u3,
      1 - 9 * u + 18 * u2 - 10 * u3,
      60 * u - 180 * u2 + 120 * u3,
      -24 * u + 84 * u2 - 60 * u3,
      3 * u - 12 * u2 + 10 * u3,
    ];
  };
}
