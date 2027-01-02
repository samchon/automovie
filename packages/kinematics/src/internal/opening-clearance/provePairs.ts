import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

/**
 * Prove that pairs keep a gap over a time, and ask again more finely only where a proof left it open.
 *
 * What lies outside the spans that a proof tells keeps the gap and its slack, so the next one gets
 * those spans alone, each with the pairs that are open in it.
 */
export function provePairs<Pair extends Pick<AutoMoviePhysicsClearanceProof.IPair, "a" | "b">>(
  props: IProps<Pair>,
): IProven<Pair> {
  const { ask, gap, slacks, resolution, place } = props;
  const finalGap = AutoMovieGeometryBinary64Operations.upperSum(gap, 2 * (slacks.at(-1) ?? 0));
  // Refined parts may end inside the route. Only its actual end is excluded.
  const empty: AutoMoviePhysicsClearanceProof.Empty = (from) => from[0] === props.interval.end;
  const rest: IRest<Pair>[] = [];
  let least: number = Infinity;
  let parts: readonly IPart<Pair>[] = [
    { interval: props.interval, pairs: props.pairs },
  ];
  for (const [turn, slack] of slacks.entries()) {
    const padded = AutoMovieGeometryBinary64Operations.upperSum(gap, 2 * slack);
    const outside = AutoMovieGeometryBinary64Operations.lowerSum(padded, -slack);
    const open: Map<string, IPart<Pair> & { readonly pairs: Pair[] }> = new Map();
    const leave = (pair: Pair, interval: IAutoMovieMotionInterval): void => {
      const key: string = `${interval.start} ${interval.end}`;
      const known = open.get(key);
      if (known === undefined) open.set(key, { interval, pairs: [pair] });
      else known.pairs.push(pair);
    };
    for (const { interval, pairs } of parts) {
      if (pairs.length === 0) continue;
      const { start, end } = interval;
      const most: number = 4 * Math.ceil((end - start) / resolution) + 1024;
      let placed: number = 0;
      const answers = ask({
        // A proof may fall short by the slack. The second one keeps rounding out of the answer.
        pairs: pairs.map(({ a, b }) => ({ type: "apart", a, b, gap: padded })),
        blockedGap: gap,
        domain: [{ from: start, to: end }],
        empty,
        place: (at, out) => {
          ++placed;
          place(at, out);
        },
        vary: props.vary,
        bend: props.bend,
        slack,
        resolution: Float64Array.of(resolution),
        until: "whole",
        most,
        ...(props.shapes !== undefined && { shapes: props.shapes }),
      }).value;
      for (const [i, pair] of pairs.entries()) {
        const answer: AutoMoviePhysicsClearanceProof.IAnswer = answers[i]!;
        const { type, spans } = answer;
        let nearest = Infinity;
        const retain = type === "untested" ||
          spans.some(({ worst, missed, cause }) => cause === "budget" || cause === "unsupported" ||
            [missed.from, worst, missed.to].some((sample) => {
              if (sample !== null && sample.at[0]! >= props.interval.start && sample.at[0]! < props.interval.end) {
                nearest = Math.min(nearest, sample.gapUpperBound);
                return sample.gapUpperBound < gap ||
                  (sample.gapUpperBound === gap && sample.gapUpperBoundExclusive === true);
              }
              return false;
            }));
        // A lower bound over the whole domain proves the physical gap.
        // If a witness already lies inside even the last padding, no
        // renewal can prove that padded separation. Keep the proven bound.
        if (!retain && answer.least >= gap &&
          (type === "clear" || nearest < finalGap || (turn === slacks.length - 1 && spans.length > 0)))
          least = Math.min(least, answer.least);
        else if (retain || turn === slacks.length - 1)
          rest.push({ pair, answer, interval, isSpent: placed >= most });
        else if (spans.length === 0) leave(pair, interval);
        else {
          least = Math.min(least, outside);
          // A padded witness can split a connected search into many leaves.
          // Give that search one pose allowance, without bridging a proven gap.
          let begin = spans[0]!.from[0]!;
          let finish = spans[0]!.to[0]!;
          for (let index = 1; index < spans.length; ++index) {
            const next = spans[index]!;
            if (next.from[0] !== finish) {
              leave(pair, { start: begin, end: finish });
              begin = next.from[0]!;
            }
            finish = next.to[0]!;
          }
          leave(pair, { start: begin, end: finish });
        }
      }
    }
    parts = [...open.values()];
  }
  return { least, rest };
}

/** What is asked of the pairs. */
interface IProps<Pair> {
  /** The proof over the solids of all links. */
  readonly ask: AutoMoviePhysicsClearanceProof.Prove;
  readonly pairs: readonly Pair[];

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Metres that every pair has to keep. */
  readonly gap: number;

  /** Metres by which each proof may be short, falling. */
  readonly slacks: readonly number[];

  /** Seconds below which the end of a breach is not refined. */
  readonly resolution: number;
  readonly place: AutoMoviePhysicsClearanceProof.Place;
  readonly vary: AutoMoviePhysicsClearanceProof.Vary;
  readonly bend: AutoMoviePhysicsClearanceProof.Bend;
  readonly shapes?: AutoMoviePhysicsClearanceProof.IShapes;
}

/** What is known of the pairs. */
interface IProven<Pair> {
  /** Metres that every pair keeps wherever nothing is left. Infinity when it is proven nowhere. */
  readonly least: number;

  /** What misses the gap or stays open. */
  readonly rest: readonly IRest<Pair>[];
}

/** A pair of which a proof ended with something else than the gap. */
interface IRest<Pair> {
  readonly pair: Pair;
  readonly answer: AutoMoviePhysicsClearanceProof.IAnswer;

  /** The time over which it was asked. */
  readonly interval: IAutoMovieMotionInterval;

  /** Whether the proof placed as many poses as it may. */
  readonly isSpent: boolean;
}

/** Pairs that are open over one time. */
interface IPart<Pair> {
  readonly interval: IAutoMovieMotionInterval;
  readonly pairs: readonly Pair[];
}
