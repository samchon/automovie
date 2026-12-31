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
 * Disjoint sets of tied moments are maintained as rooted parent trees whose edges carry
 * exact time offsets to each set's root.
 *
 * @returns Places in the list, in the order of time.
 */
export function orderTied(props: {
  readonly moments: readonly IAutoMovieResolvedMoment[];
  readonly durations: readonly IAutoMovieResolvedDuration[];
  readonly listed: readonly number[];
}): readonly number[] {
  const { moments, durations, listed } = props;
  if (listed.length < 2) return [...listed.keys()];
  return orderTied.prepare(moments, durations).order(listed);
}

export namespace orderTied {
  /** Index stated seconds and exact offsets once for all tracks of a reading. */
  export function prepare(
    moments: readonly IAutoMovieResolvedMoment[],
    durations: readonly IAutoMovieResolvedDuration[],
  ) {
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
    const trace = (moment: number): ITie => {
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
      const [first, last]: readonly [ITie, ITie] = [trace(from), trace(to)];
      // Two ways that tie the same moments unlike contradict each other, which the solve tells.
      if (first.root === last.root) continue;
      const seconds: number = first.seconds + least - last.seconds;
      if (last.root === 0)
        [above[first.root], behind[first.root]] = [0, -seconds];
      else [above[last.root], behind[last.root]] = [first.root, seconds];
    }
    // Cache only complete paths once the tree is final. Shortening an intermediate
    // path would regroup additions for its descendants and change rounded ties.
    const placesByMoment: (ITie | undefined)[] = [];
    const placeOf = (moment: number): ITie => {
      placesByMoment[moment] ??= trace(moment);
      return placesByMoment[moment];
    };
    return {
      order(listed: readonly number[]): readonly number[] {
        const ties: readonly ITie[] = listed.map(placeOf);
        const groups: Map<number, number[]> = new Map();
        ties.forEach(({ root }, place: number): void => {
          const group = groups.get(root);
          if (group) group.push(place);
          else groups.set(root, [place]);
        });
        const ordered: number[] = [...listed.keys()];
        for (const places of groups.values()) {
          if (places.length === 1) continue;
          [...places]
            .sort((a: number, b: number): number => ties[a]!.seconds - ties[b]!.seconds || a - b)
            .forEach((place: number, index: number): void => {
              ordered[places[index]!] = place;
            });
        }
        return ordered;
      },
      /** Preserve a positive stated gap even when it is shorter than a default separation. */
      separation(from: number, to: number, fallback: number): number {
        const a = placeOf(from);
        const b = placeOf(to);
        const gap = b.seconds - a.seconds;
        return a.root === b.root && gap > 0 ? Math.min(gap, fallback) : fallback;
      },
    };
  }
}

/** Where a moment stands among those that are tied to it. */
interface ITie {
  /** The moment from which they are counted. */
  readonly root: number;

  /** Seconds behind it. */
  readonly seconds: number;
}
