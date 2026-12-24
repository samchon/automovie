import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRandom,
  IAutoMovieMotionMovementRecurring as Recurring,
} from "@automovie/interface";

import type { IRecurringForm } from "./IRecurringForm";
import type { IRecurringSpan } from "./IRecurringSpan";

/** Draw complete acts inside standing states, then serialize competing writes. */
export function scheduleRecurring(
  movement: Context.IData<Recurring>,
  acts: readonly IRecurringForm[][],
  chain: readonly IRecurringForm[][],
): IRecurringSpan[][] | null {
  const { seed, start, end } = movement;
  const random: IAutoMovieRandom = Random.createRandom(
    Random.deriveSeed(seed, "recurring"),
  );
  const tracks: IRecurringSpan[][] = Array.from(
    { length: acts.length + 1 },
    () => [],
  );
  const states: readonly Context.IData<Recurring.IState>[] = movement.chain ??
    [];
  const indices: Map<string, number> = new Map(
    states.map(({ id }, i) => [id, i]),
  );
  const transitions = states.map(({ next }) => {
    let total: number = 0;
    const choices = Object.entries(next).map(([id, weight]) => ({
      index: indices.get(id)!,
      upper: total += weight,
    }));
    return { choices, total };
  });
  // A renewal consists of one form and a standing gap. Before contention
  // mean cycle seconds = 60 / rate or mean occupied seconds / share.
  const gaps: number[] = acts.map((forms, i) => {
    const mean: number = forms.reduce((sum, { body }) =>
      sum + (body.end - body.start) / forms.length, 0);
    const often: Recurring.IAct["often"] = movement.acts[i]!.often;
    return often.type === "rate" ? 60 / often.rate - mean : mean * ((1 - often.share) / often.share);
  });
  if (gaps.some((gap) => !(gap >= 0 && Number.isFinite(gap)))) return null;
  const streams: IAutoMovieRandom[] = acts.map((_, i) =>
    random.stream("act", String(i)),
  );
  const draws: number[] = acts.map(() => 0);
  const changes: IAutoMovieRandom = random.stream("states");
  let state: number = 0;
  let from: number = start;
  for (let visit: number = 0; from < end; ++visit) {
    let to: number = end;
    const current: Context.IData<Recurring.IState> | undefined = states[state];
    if (current) {
      // P(duration > n) = stays^n for integral seconds, including the first
      // compulsory second. Invert once even for a long uninterrupted stand.
      const seconds: number = current.stays === 0 ? 1 :
        1 + Math.floor(Math.log1p(-changes.float(3 * visit)) / Math.log(current.stays));
      to = Math.min(end, from + seconds);
      if (!(to > from)) return null;
    }
    const choices: IRecurringForm[] | undefined = chain[state];
    if (choices?.length) {
      const form: IRecurringForm = choices[Math.floor(
        changes.float(3 * visit + 1) * choices.length,
      )]!;
      tracks[0]!.push({ start: from, end: to, form });
    } else {
      const candidates: (IRecurringSpan & { track: number })[] = [];
      for (const [i, forms] of acts.entries()) {
        const stream: IAutoMovieRandom = streams[i]!;
        let cursor: number = from;
        while (cursor < to) {
          // LLVM llvmorg-18.1.8 libcxx/include/__random/exponential_distribution.h:90.
          // A memoryless standing gap can restart after an intervening state.
          const draw: number = draws[i]!;
          draws[i] = draw + 1;
          const a: number = cursor -
            gaps[i]! * Math.log1p(-stream.float(2 * draw));
          if (a >= to) break;
          const form: IRecurringForm = forms[Math.floor(
            stream.float(2 * draw + 1) * forms.length,
          )]!;
          const b: number = a + (form.body.end - form.body.start);
          if (!(b > a)) return null;
          if (b > to) break;
          candidates.push({ start: a, end: b, form, track: i + 1 });
          cursor = b;
        }
      }
      const busy: Map<string, number> = new Map();
      let support: number = from;
      // Preserve draw order on a tie. Delay the entire local clock until all
      // its channels are free, omitting only acts that no longer fit.
      for (const span of candidates.sort((a, b) => a.start - b.start)) {
        const { form } = span;
        const track: IRecurringSpan[] = tracks[span.track]!;
        let start: number = Math.max(
          span.start,
          track.at(-1)?.end ?? from,
          form.support ? support : from,
        );
        for (const id of form.turns)
          start =
          Math.max(start, busy.get(id) ?? from);
        const end: number = start + (form.body.end - form.body.start);
        if (!(end > start)) return null;
        if (end > to) continue;
        if (form.support) support = end;
        for (const id of form.turns) busy.set(id, end);
        track.push({ start, end, form });
      }
    }
    if (to === end) break;
    // LLVM llvmorg-18.1.8 libcxx/include/__random/discrete_distribution.h:158.
    const transition = transitions[state]!;
    const pick: number = changes.float(3 * visit + 2);
    state =
      transition.choices.find(({ upper }) => pick < upper / transition.total)!.index;
    from = to;
  }
  return tracks.filter((track) => track.length);
}
