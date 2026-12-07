import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * The eased roll's angle and its first two derivatives along the station
 * (`IRoll.eases`).
 *
 * @evidence contracts/development/implementation.md#principled-implementation On a stretch the slope is `m S(x / a)` over the first ease, `m` between, `m S((L - x) / b)` over the last, `S` the quintic smoothstep whose integral over its window is half the window, so the angle is the closed-form integral and reaches the second value exactly with `m = d / (L - (a + b) / 2)`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One stretch search and one polynomial per read.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Require finite nonnegative ease windows and enforce their disjointness on changing-angle stretches. Equal endpoint angles own an exact constant, so no ease window is read on that stretch.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the knot count per read; no solve.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The admission runs once at creation and the closure serves every read.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure borrows the roll's three arrays.
 * @evidence contracts/development/common.md#meaningful-documentation States the law, its units and each refusal.
 */
export function humanConicLoftEased(
  roll: IAutoMovieHumanConicLoft.IRoll,
): (station: number) => [number, number, number] {
  const { knots, values }: IAutoMovieHumanConicLoft.IRoll = roll;
  const eases: number[] | undefined = roll.eases;
  if (
    eases === undefined ||
    eases.length !== knots.length ||
    values.length !== knots.length ||
    knots.length < 2
  )
    throw new Error(
      "roll: an eased roll needs one value and one ease per knot, at least two knots",
    );
  for (let i: number = 0; i + 1 < knots.length; ++i) {
    if (knots[i + 1]! <= knots[i]!)
      throw new Error("roll: the knots must increase");
    const start: number = eases[i]!;
    const end: number = eases[i + 1]!;
    // Placement holds the material angle across a turn. Its represented
    // endpoint difference can round below the sum of the two inactive eases.
    if (
      start < 0 ||
      end < 0 ||
      (values[i] !== values[i + 1] && start + end > knots[i + 1]! - knots[i]!)
    )
      throw new Error(
        "roll: the eases of the stretch from " +
          knots[i] +
          " to " +
          knots[i + 1] +
          " mm are negative or longer than it",
      );
  }
  // The quintic smoothstep, its integral from 0 and its derivative, at a share of its window.
  function step(t: number): number {
    return t * t * t * (10 + t * (-15 + 6 * t));
  }
  function lift(t: number): number {
    return t * t * t * t * (2.5 + t * (-3 + t));
  }
  function rate(t: number): number {
    return 30 * t * t * (1 - t) * (1 - t);
  }
  return (station: number): [number, number, number] => {
    if (station <= knots[0]!) return [values[0]!, 0, 0];
    if (station >= knots.at(-1)!) return [values.at(-1)!, 0, 0];
    let i: number = 0;
    while (station > knots[i + 1]!) ++i;
    const [from, to]: [number, number] = [values[i]!, values[i + 1]!];
    if (from === to) return [from, 0, 0];
    const [L, a, b]: [number, number, number] = [
      knots[i + 1]! - knots[i]!,
      eases[i]!,
      eases[i + 1]!,
    ];
    const m: number = (to - from) / (L - (a + b) / 2);
    const x: number = station - knots[i]!;
    if (x < a)
      return [
        from + m * a * lift(x / a),
        m * step(x / a),
        (m * rate(x / a)) / a,
      ];
    if (x <= L - b) return [from + m * (x - a / 2), m, 0];
    const t: number = (L - x) / b;
    return [to - m * b * lift(t), m * step(t), (-m * rate(t)) / b];
  };
}
