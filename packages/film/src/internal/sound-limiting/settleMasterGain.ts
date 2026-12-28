/**
 * Find the gain at which a master meets its loudness, and return the closest master made.
 *
 * The first correction adds what the limiter took. Each later one follows the line through the last
 * two masters, because a limiter lets less and less of a gain through. Quiet
 * blocks that begin to count can throw the loudness past the target, so a gain never leaves the
 * range between one that was too low and one that was too high, and that range halves at least with every
 * second master.
 *
 * @param props.first Gain of the first master, in dB.
 * @param props.highest Gain above which nothing more is heard, in dB.
 * @param props.master Make the master at a gain. It is given the closest one so
 *   far, which it has to leave as it is, and tells by how many LU the new one misses the
 *   target, positive where it is too quiet.
 */
export function settleMasterGain<Master extends { readonly miss: number }>(
  props: {
    readonly first: number;
    readonly highest: number;
    readonly toleranceLu: number;
    readonly master: (gainDb: number, closest: Master | null) => Master;
  },
): Master {
  const { highest, toleranceLu }: typeof props = props;
  let gain: number = Math.min(props.first, highest);
  let last: Master = props.master(gain, null);
  let closest: Master = last;
  let older: { readonly gain: number; readonly miss: number } | null = null;
  let low: number = -Infinity;
  let high: number = Infinity;
  let range: number = Infinity;
  for (
    let made: number = 1;
    Math.abs(last.miss) > toleranceLu && made < MAX_MASTERS;
    ++made
  ) {
    if (last.miss > 0) low = gain;
    else high = gain;
    const slope: number = older === null
      ? 1
      : (older.miss - last.miss) / (gain - older.gain);
    // A quiet master that no longer answers at all goes to the highest gain. A line that falls,
    // or that comes from a silent master, tells nothing.
    const follows: boolean = slope < Infinity &&
      (slope > 0 || (slope === 0 && last.miss > 0));
    let next: number = Math.min(
      highest,
      gain + last.miss / (follows ? slope : 1),
    );
    const width: number = high - low;
    if (
      width < Infinity &&
      (width > range / 2 || next <= low || next >= high ||
        Math.abs(next - gain) < FINEST_STEP_DB)
    )
      next = (low + high) / 2;
    range = width;
    if (Math.abs(next - gain) < FINEST_STEP_DB) break;
    older = { gain, miss: last.miss };
    gain = next;
    last = props.master(gain, closest);
    if (Math.abs(last.miss) < Math.abs(closest.miss)) closest = last;
  }
  return closest;
}

/** Masters after which the closest one is returned. */
const MAX_MASTERS: number = 32;

/** A gain step that no loudness meter can tell, in dB. */
const FINEST_STEP_DB: number = 0.001;
