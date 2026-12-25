import type { ITimed } from "../leg-solving/ITimed";

/**
 * Whether a stated rate moves a coordinate at a second, so that no pose finds it.
 *
 * Where the run begins it has moved nothing yet, so another way may lead there. Where it ends its
 * value is what it has run to, and what leads on begins at that.
 */
export function isRated(
  { rates }: Pick<ITimed, "rates">,
  body: number,
  coordinate: number,
  second: number,
): boolean {
  return rates.some(
    ({ body: other, coordinate: moved, interval: { start, end } }) =>
      other === body && moved === coordinate && start < second && second <= end,
  );
}
