/**
 * Quintic Hermite span between two owners' jets in one shared parameter:
 * each end's value, first and second derivative per unit of that parameter
 * (`[value, d1, d2]`, any dimension), the span `h` long, read at `u` in
 * `[0, 1]`. It reproduces both jets exactly, so the span is C2 to both
 * owners whatever they are (a J1 or J3 copy at the owners' own speed); a
 * jet whose second derivative is zero is a natural end. Outside `[0, 1]`
 * it holds the end values.
 *
 * @param lo The lower owner's jet at `u = 0`.
 * @param hi The upper owner's jet at `u = 1`.
 * @param h Length of the span in the jets' parameter.
 * @param u Place in the span.
 */
export function humanSeamQuintic(
  lo: readonly (readonly number[])[],
  hi: readonly (readonly number[])[],
  h: number,
  u: number,
): number[] {
  const t: number = Math.min(1, Math.max(0, u));
  const t2: number = t * t;
  const t3: number = t2 * t;
  const t4: number = t3 * t;
  const t5: number = t4 * t;
  const a0: number = 1 - 10 * t3 + 15 * t4 - 6 * t5;
  const a1: number = h * (t - 6 * t3 + 8 * t4 - 3 * t5);
  const a2: number = h * h * 0.5 * (t2 - 3 * t3 + 3 * t4 - t5);
  const b2: number = h * h * 0.5 * (t3 - 2 * t4 + t5);
  const b1: number = h * (-4 * t3 + 7 * t4 - 3 * t5);
  const b0: number = 10 * t3 - 15 * t4 + 6 * t5;
  return lo[0]!.map(
    (v: number, k: number): number =>
      a0 * v +
      a1 * lo[1]![k]! +
      a2 * lo[2]![k]! +
      b2 * hi[2]![k]! +
      b1 * hi[1]![k]! +
      b0 * hi[0]![k]!,
  );
}
