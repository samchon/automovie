import type { ICoveredWay } from "./ICoveredWay";

/**
 * Tell the second at which something has covered a way since another second, or answer `null` when it
 * never does.
 *
 * @param from The second from which the way counts.
 * @param metres The way.
 * @param near Metres that may lack at the end.
 */
export function secondCovered(
  covered: ICoveredWay,
  from: number,
  metres: number,
  near: number,
): number | null {
  const last: ICoveredWay.IStep | undefined = covered.at(-1);
  if (last === undefined) return null;
  const whole: number = last.metres + wayIn(last, last.end);
  const goal: number = metresAt(covered, from) + metres;
  if (goal > whole + near) return null;
  const step: ICoveredWay.IStep = (covered.find(
    (one) => goal <= one.metres + wayIn(one, one.end),
  ) ?? covered.find((one) => whole <= one.metres + wayIn(one, one.end)))!;
  const { start, end, speeds: [first, then] } = step;
  // The root of an even change of speed, in the form that divides by no small difference.
  const left: number = Math.max(0, Math.min(goal, whole) - step.metres);
  const gain: number = (then - first) / (end - start);
  const reached: number = first +
    Math.sqrt(Math.max(0, first * first + 2 * gain * left));
  return reached > 0 ? Math.min(end, start + (2 * left) / reached) : start;
}

/** Metres that are covered at a second. */
function metresAt(covered: ICoveredWay, second: number): number {
  const step: ICoveredWay.IStep | undefined = [...covered].reverse().find(
    ({ start }) => start <= second,
  );
  return step === undefined ? 0 : step.metres + wayIn(step, second);
}

/** Metres from the begin of a step up to a second. */
function wayIn(
  { start, end, speeds: [first, last] }: ICoveredWay.IStep,
  second: number,
): number {
  const gone: number = Math.min(second, end) - start;
  return gone * (first + ((last - first) * gone) / (2 * (end - start)));
}
