export function solidBlendBasis(t: number): number[][] {
  const t2: number = t * t;
  const t3: number = t2 * t;
  const t4: number = t3 * t;
  const t5: number = t4 * t;
  return [
    [
      1 - 10 * t3 + 15 * t4 - 6 * t5,
      t - 6 * t3 + 8 * t4 - 3 * t5,
      0.5 * t2 - 1.5 * t3 + 1.5 * t4 - 0.5 * t5,
      0.5 * t3 - t4 + 0.5 * t5,
      -4 * t3 + 7 * t4 - 3 * t5,
      10 * t3 - 15 * t4 + 6 * t5,
    ],
    [
      -30 * t2 + 60 * t3 - 30 * t4,
      1 - 18 * t2 + 32 * t3 - 15 * t4,
      t - 4.5 * t2 + 6 * t3 - 2.5 * t4,
      1.5 * t2 - 4 * t3 + 2.5 * t4,
      -12 * t2 + 28 * t3 - 15 * t4,
      30 * t2 - 60 * t3 + 30 * t4,
    ],
    [
      -60 * t + 180 * t2 - 120 * t3,
      -36 * t + 96 * t2 - 60 * t3,
      1 - 9 * t + 18 * t2 - 10 * t3,
      3 * t - 12 * t2 + 10 * t3,
      -24 * t + 84 * t2 - 60 * t3,
      60 * t - 180 * t2 + 120 * t3,
    ],
  ];
}
