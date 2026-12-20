/**
 * The quintic Hermite basis on the unit interval, or its derivative of `order`
 * in `u`, as the weights `[f_0, f'_0, f''_0, f''_1, f'_1, f_1]`.
 *
 * A caller whose results are pinned to separately rounded powers passes its
 * own `u3`, `u4` and `u5`; order 1 reads no `u5`, and order 2 no `u4` either.
 */
export function quinticHermiteBasis(
  u: number,
  order: 0 | 1 | 2,
  u3: number = u * u * u,
  u4: number = u3 * u,
  u5: number = u4 * u,
): number[] {
  const u2: number = u * u;
  if (order === 2)
    return [
      -60 * u + 180 * u2 - 120 * u3,
      -36 * u + 96 * u2 - 60 * u3,
      1 - 9 * u + 18 * u2 - 10 * u3,
      3 * u - 12 * u2 + 10 * u3,
      -24 * u + 84 * u2 - 60 * u3,
      60 * u - 180 * u2 + 120 * u3,
    ];
  if (order === 1)
    return [
      -30 * u2 + 60 * u3 - 30 * u4,
      1 - 18 * u2 + 32 * u3 - 15 * u4,
      u - 4.5 * u2 + 6 * u3 - 2.5 * u4,
      1.5 * u2 - 4 * u3 + 2.5 * u4,
      -12 * u2 + 28 * u3 - 15 * u4,
      30 * u2 - 60 * u3 + 30 * u4,
    ];
  return [
    1 - 10 * u3 + 15 * u4 - 6 * u5,
    u - 6 * u3 + 8 * u4 - 3 * u5,
    0.5 * u2 - 1.5 * u3 + 1.5 * u4 - 0.5 * u5,
    0.5 * u3 - u4 + 0.5 * u5,
    -4 * u3 + 7 * u4 - 3 * u5,
    10 * u3 - 15 * u4 + 6 * u5,
  ];
}
