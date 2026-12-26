import type { IScoreJump } from "./IScoreJump";
import type { IScoreRepeat } from "./IScoreRepeat";
import { MAX_SCORE_BARS } from "./MAX_SCORE_BARS";

/**
 * List the bars in the order in which their repeats and jumps play them.
 *
 * A backward repeat returns to the forward one before it, or to the bar after
 * the last finished repeat. It is played twice unless its `times` or the highest
 * number of its endings says more. An ending is played on the times it names.
 *
 * A jump is taken once, when the repeat of its own bar is done, or on the
 * playings that `time-only` lists. After a jump a repeat is taken only with
 * `after-jump`, otherwise its last ending is played; and only then a coda jump
 * and the fine count, unless they list their own playings.
 *
 * @reference W3C MusicXML 4.0, elements `repeat`, `ending` and `sound`
 * @param report Told of a jump whose sign is missing.
 */
export function playScoreBars(
  marks: readonly IScoreRepeat[],
  report: (bar: number, reason: string) => void,
): { bar: number; pass: number }[] {
  const runs: readonly (IEndings | null)[] = endingsOf(marks);
  const counts: number[] = marks.map((): number => 0);
  const taken: Set<IScoreJump> = new Set();
  const played: { bar: number; pass: number }[] = [];
  const maxSteps: number = Math.max(MAX_SCORE_BARS * 4, marks.length * 4);
  let steps: number = 0;
  let start: number = 0;
  let pass: number = 1;
  let jumped: boolean = false;
  let at: number = 0;
  while (at < marks.length) {
    if (played.length >= MAX_SCORE_BARS || ++steps > maxSteps) {
      report(
        at,
        `repeat expansion exceeded the limit of ${MAX_SCORE_BARS} played bars; remaining repeats were left out`,
      );
      break;
    }
    const mark: IScoreRepeat = marks[at]!;
    const run: IEndings | null = runs[at]!;
    if (mark.forward && at !== start) {
      start = at;
      pass = 1;
    }
    const wanted: number =
      run !== null && jumped && !run.afterJump ? run.last : pass;
    if (
      mark.endings !== null &&
      mark.endings.length !== 0 &&
      !mark.endings.includes(wanted)
    ) {
      advance(run);
      continue;
    }
    played.push({ bar: at, pass: ++counts[at]! });

    if (mark.fine !== null && due(mark.fine, jumped)) break;
    if (
      mark.tocoda !== null &&
      due(mark.tocoda, jumped) &&
      jump(mark.tocoda, find(mark.tocoda.target, "coda"), "coda")
    )
      continue;
    if (mark.backward !== null && (!jumped || mark.backward.afterJump)) {
      if (pass < Math.max(mark.backward.times ?? 2, run?.last ?? 0)) {
        ++pass;
        at = start;
        continue;
      }
      if (run === null) {
        start = at + 1;
        pass = 1;
      }
    }
    if (
      mark.dacapo !== null &&
      due(mark.dacapo, true) &&
      jump(mark.dacapo, 0, "")
    )
      continue;
    if (
      mark.dalsegno !== null &&
      due(mark.dalsegno, true) &&
      jump(mark.dalsegno, find(mark.dalsegno.target, "segno"), "segno")
    )
      continue;
    advance(run);
  }
  return played;

  /** Go to the next bar. A section ends with the last of its endings. */
  function advance(run: IEndings | null): void {
    ++at;
    if (run !== null && at > run.end) {
      start = at;
      pass = 1;
    }
  }

  /** Whether a mark acts on this playing. */
  function due(mark: IScoreJump, open: boolean): boolean {
    return mark.times === null
      ? open && !taken.has(mark)
      : mark.times.includes(counts[at]!);
  }

  function find(target: string, sign: "segno" | "coda"): number {
    return marks.findIndex((mark: IScoreRepeat): boolean =>
      mark[sign].includes(target),
    );
  }

  /** Continue at a bar. False if its sign is missing. */
  function jump(mark: IScoreJump, bar: number, sign: string): boolean {
    taken.add(mark);
    if (bar < 0) {
      report(
        at,
        `no ${sign} is named "${mark.target}", so its jump is not taken`,
      );
      return false;
    }
    at = bar;
    start = bar;
    pass = 1;
    jumped = true;
    return true;
  }
}

/** Neighbouring bars inside endings, which close one repeated section. */
interface IEndings {
  /** Last bar. */
  end: number;

  /** Highest time that an ending names. */
  last: number;

  /** Whether the repeat is taken again after a jump. */
  afterJump: boolean;
}

/** The endings that each bar belongs to, or null. */
function endingsOf(marks: readonly IScoreRepeat[]): (IEndings | null)[] {
  const runs: (IEndings | null)[] = [];
  for (const [bar, mark] of marks.entries()) {
    if (mark.endings === null) {
      runs.push(null);
      continue;
    }
    const before: IEndings | null = runs[bar - 1] ?? null;
    const run: IEndings =
      before === null || mark.forward
        ? { end: bar, last: 0, afterJump: false }
        : before;
    run.end = bar;
    run.last = Math.max(run.last, ...mark.endings);
    run.afterJump ||= mark.backward?.afterJump === true;
    runs.push(run);
  }
  return runs;
}
