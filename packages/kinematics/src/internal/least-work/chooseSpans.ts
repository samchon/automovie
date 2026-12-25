import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { listUnknowns } from "../staging-reading/listUnknowns";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import type { ISpanDraft } from "./ISpanDraft";
import { correctionTime } from "./correctionTime";
import { growOpenSet } from "./growOpenSet";
import { meetsTime } from "./meetsTime";
import { placedUnknowns } from "./placedUnknowns";
import { priceSpan } from "./priceSpan";
import { targetSeconds } from "./targetSeconds";

/**
 * Choose which solves mend the violations of a movement.
 *
 * Each violation opens what it lets move and nothing else has decided, with all that other
 * statements connect to it. Then it takes its time, and what counts in that time may
 * connect more, so both are found again until neither grows. Two that share something open
 * and whose times overlap are one. A violation that nothing may mend gives no span and
 * stays in the list of violations.
 */
export function chooseSpans(
  props: AutoMovieKinematicsBaseChecking.IProps,
  findings: readonly IFinding[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedSpan[]> {
  if (findings.length === 0) return { success: true, value: [] };
  const { staging } = props;
  const roots: Int32Array = numberUnknowns(staging);
  const found = placedUnknowns(props, roots);
  if (!found.success) return found;
  const placed: readonly IPlacedUnknown[] = found.value;
  const graph: growOpenSet.IIndex = growOpenSet.prepare(props, roots);

  const drafts: ISpanDraft[] = [];
  for (let index: number = 0; index < findings.length; ++index) {
    let draft: ISpanDraft = settle([index]);
    if (draft.open.unknowns.size === 0) continue;
    for (let other: number = 0; other < drafts.length; ) {
      if (!touches(draft, drafts[other]!)) ++other;
      else {
        // A joined span may reach others that neither of both had reached.
        draft =
          settle([...draft.findings, ...drafts.splice(other, 1)[0]!.findings].sort(rising));
        other = 0;
      }
    }
    drafts.push(draft);
  }
  drafts.sort(
    (a: ISpanDraft, b: ISpanDraft): number => a.interval.start - b.interval.start || a.findings[0]! - b.findings[0]!,
  );

  const spans: IAutoMovieResolvedSpan[] = [];
  for (const { findings: own, violated, interval, open } of drafts) {
    const unknowns: readonly IAutoMovieResolvedPart.IUnknown[] = listUnknowns(
      roots,
      open.unknowns,
    );
    const wrong: readonly IFinding[] = own.map(
      (index: number): IFinding => findings[index]!,
    );
    const price = priceSpan(props, unknowns, open, wrong, interval);
    if (!price.success) return price;
    const statements: Int32Array = Int32Array.from(open.statements).sort(
      rising,
    );
    const { worst } = wrong.reduce(
      (a: IFinding, b: IFinding): IFinding => (b.weight > a.weight ? b : a),
    );
    const targets: readonly number[] = Array.from(statements)
      .flatMap((number: number): readonly number[] => targetSeconds(props, staging.statements[number]!))
      .filter((second: number): boolean => second >= violated.start && second <= violated.end);
    spans.push({
      interval,
      violated,
      violations: Int32Array.from(own),
      statements,
      worst,
      seconds: Float64Array.from(targets.length === 0 ? [worst] : new Set(targets)).sort(
        rising,
      ),
      price: price.value,
      unknowns,
    });
  }
  return { success: true, value: spans };

  function settle(indexes: readonly number[]): ISpanDraft {
    const own: readonly IFinding[] = indexes.map(
      (index: number): IFinding => findings[index]!,
    );
    const violated: IAutoMovieMotionInterval = {
      start: Math.min(...own.map((one: IFinding): number => one.interval.start)),
      end: Math.max(...own.map((one: IFinding): number => one.interval.end)),
    };
    const decided: ReadonlySet<number> = new Set(
      placed.filter((one: IPlacedUnknown): boolean => meetsTime(one.interval, violated)).map(
        (one: IPlacedUnknown): number => one.unknown,
      ),
    );
    const seeds: readonly number[] = own.flatMap(
      ({ statement, reads }: IFinding): number[] =>
        (statement < 0 ? reads : props.reads.statements[statement]!.may).flatMap(
          (unknown) => unknownNumbers(roots, unknown),
        ),
    );
    let open: IOpenSet = {
      unknowns: new Set(
        seeds.filter((number: number): boolean => !decided.has(number)),
      ),
      statements: new Set(
        own.map((one: IFinding): number => one.statement).filter(
          (number: number): boolean => number >= 0,
        ),
      ),
    };
    let interval: IAutoMovieMotionInterval = violated;
    for (
      let size: number = -1;
      size < open.unknowns.size + open.statements.size;
    ) {
      size = open.unknowns.size + open.statements.size;
      open = growOpenSet(props, roots, decided, interval, open, graph);
      interval = correctionTime(props, roots, placed, violated, own, open);
      open = growOpenSet(props, roots, decided, interval, open, graph);
    }
    return { findings: indexes, violated, interval, open };
  }
}

function rising(a: number, b: number): number {
  return a - b;
}

/** Whether two corrections would move one thing at one time. */
function touches(one: ISpanDraft, other: ISpanDraft): boolean {
  return meetsTime(one.interval, other.interval) &&
    [...one.open.unknowns].some((
    number: number,
  ): boolean => other.open.unknowns.has(number));
}
