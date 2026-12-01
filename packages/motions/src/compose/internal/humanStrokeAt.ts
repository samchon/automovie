import type { IHumanStrokeClock } from "./IHumanStrokeClock";
import type { IHumanStrokeAt } from "./IHumanStrokeAt";
import { humanStrokeSwing } from "./humanStrokeSwing";

/*
 * Where a second falls on the clock: the first cycle's start before the
 * window, the last cycle's end after it.
 */
export function humanStrokeAt(clock: IHumanStrokeClock, seconds: number): IHumanStrokeAt {
  const last: number = clock.amplitudes.length - 1;
  if (seconds <= clock.bounds[0]!) return { cycle: 0, share: 0, swing: 0 };
  if (seconds >= clock.bounds[last + 1]!)
    return { cycle: last, share: 1, swing: 0 };
  let cycle: number = 0;
  while (seconds >= clock.bounds[cycle + 1]!) ++cycle;
  const share: number =
    (seconds - clock.bounds[cycle]!) /
    (clock.bounds[cycle + 1]! - clock.bounds[cycle]!);
  return { cycle, share, swing: clock.amplitudes[cycle]! * humanStrokeSwing(share) };
}
