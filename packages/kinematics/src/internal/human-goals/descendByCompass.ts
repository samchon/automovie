/**
 * Lower a cost over angles by steps along each of them until it vanishes.
 *
 * Each pass steps both ways along every angle and keeps a step that gains
 * enough. A pass without a gain halves the step. This is compass search. The
 * gain that a step owes, a share of its square, is the paper's sufficient
 * decrease and bounds the number of passes.
 *
 * @reference Kolda, Lewis and Torczon, "Optimization by Direct Search: New
 *   Perspectives on Some Classical and Modern Methods", SIAM Review 45(3), 2003,
 *   385-482, sections 3.1 (compass search) and 3.7.1 (sufficient decrease).
 * @param seed The angles to start from, degrees.
 * @param spans The least and the greatest value of each angle. An angle with equal ends stays.
 * @param cost Zero where the angles are admitted, else positive.
 * @returns The angles with the least cost found.
 */
export function descendByCompass(
  seed: readonly number[],
  spans: readonly (readonly [number, number])[],
  cost: (angles: readonly number[]) => number,
): { readonly angles: readonly number[]; readonly cost: number } {
  let angles: readonly number[] = seed;
  let least: number = cost(angles);
  for (let step: number = FIRST; least > 0 && step >= LAST;) {
    let gained: boolean = false;
    for (const [index, [from, to]] of spans.entries()) for (
      const way of
      [step, -step]
    ) {
      if (least === 0) break;
      const value: number = Math.min(Math.max(angles[index]! + way, from), to);
      if (value === angles[index]) continue;
      const trial: number[] = angles.map((angle, other) =>
        other === index ? value : angle,
      );
      const found: number = cost(trial);
      if (found === 0 || found < least - GAIN * step * step) {
        angles = trial;
        least = found;
        gained = true;
      }
    }
    if (!gained) step /= 2;
  }
  return { angles, cost: least };
}
/** Degrees of the first step, and of the last one that is still tried. */
const FIRST: number = 45;
const LAST: number = 0.5;

/** The gain that a step has to bring, a share of its square. */
const GAIN: number = 1e-4;
