import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

/**
 * Bring listed moments into the order of time, as far as it is known before any solve.
 *
 * Two moments are tied when exact distances join them, or when both have a stated second. Tied ones
 * take the places that they hold in the list together, the earliest first. Of two at one second the one
 * that is listed first stays first.
 *
 * @param props.listed Numbers of moments, each as often as it is named.
 * @returns Places in the list, in the order of time.
 *
 * @reference R. E. Tarjan, "Efficiency of a Good But Not Linear Set Union Algorithm", J. ACM 22, 1975, 215-225, https://doi.org/10.1145/321879.321884, cited from general knowledge, not opened: sets as trees with one root. Departure: each step to the root holds seconds, and trees are not balanced.
 */
export function orderTied(props: {
  readonly moments: readonly IAutoMovieResolvedMoment[];
  readonly durations: readonly IAutoMovieResolvedDuration[];
  readonly listed: readonly number[];
}): readonly number[] {
  const { moments, durations, listed } = props;
  if (listed.length < 2) return [...listed.keys()];
  // A stated second is an exact distance from the begin of the staging, which is moment 0.
  const above: Int32Array = Int32Array.from(
    moments,
    ({ second }, moment: number): number => (second === null ? moment : 0),
  );
  const behind: Float64Array = Float64Array.from(
    moments,
    ({ second }): number => second ?? 0,
  );
  behind[0] = 0;
  const placeOf = (moment: number): ITie => {
    let at: number = moment;
    let seconds: number = 0;
    while (above[at] !== at) {
      seconds += behind[at]!;
      at = above[at]!;
    }
    return { root: at, seconds };
  };
  for (const { from, to, least, most } of durations) {
    if (least !== most) continue;
    const [first, last]: readonly [ITie, ITie] = [placeOf(from), placeOf(to)];
    // Two ways that tie the same moments unlike contradict each other, which the solve tells.
    if (first.root === last.root) continue;
    const seconds: number = first.seconds + least - last.seconds;
    if (last.root === 0) [above[first.root], behind[first.root]] = [0, -seconds];
    else [above[last.root], behind[last.root]] = [first.root, seconds];
  }

  const ties: readonly ITie[] = listed.map(placeOf);
  const groups: Map<number, number[]> = new Map();
  ties.forEach(({ root }, place: number): void => {
    groups.set(root, [...(groups.get(root) ?? []), place]);
  });
  const ordered: number[] = [...listed.keys()];
  for (const places of groups.values())
    [...places]
      .sort((a: number, b: number): number => ties[a]!.seconds - ties[b]!.seconds || a - b)
      .forEach((place: number, index: number): void => {
        ordered[places[index]!] = place;
      });
  return ordered;
}

/** Where a moment stands among those that are tied to it. */
interface ITie {
  /** The moment from which they are counted. */
  readonly root: number;

  /** Seconds behind it. */
  readonly seconds: number;
}
