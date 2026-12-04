export function basis(t: number): number[] {
  const t2: number = t * t;
  const t3: number = t2 * t;
  const t4: number = t3 * t;
  const t5: number = t4 * t;

  return [
    1 - 10 * t3 + 15 * t4 - 6 * t5,
    t - 6 * t3 + 8 * t4 - 3 * t5,
    0.5 * t2 - 1.5 * t3 + 1.5 * t4 - 0.5 * t5,
    0.5 * t3 - t4 + 0.5 * t5,
    -4 * t3 + 7 * t4 - 3 * t5,
    10 * t3 - 15 * t4 + 6 * t5,
  ];
}
