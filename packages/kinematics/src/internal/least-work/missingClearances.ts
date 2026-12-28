import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { prepareMovementGround } from "../clearance-measuring/prepareMovementGround";
import { preparePairTable } from "../clearance-measuring/preparePairTable";
import { statementInterval } from "./statementInterval";

/** Find the gaps in the supplied readings under the same laws that chose the pairs. */
export function missingClearances(
  props: AutoMovieKinematicsBaseChecking.IProps,
  missing: (pair: Pair, interval: IAutoMovieMotionInterval) => void,
  separated?: Set<number>,
): void {
  const { staging, schedule, interval, pieces, clearances } = props;
  separated?.clear();
  if (staging.staging.clearance === null && !staging.statements.some((one) => {
    if (one.statement.type !== "meeting" || one.statement.law.type !== "clear")
      return false;
    const time = statementInterval(one, schedule);
    return time !== null && time.start <= interval.end && interval.start <= time.end;
  })) return;
  const ground = props.prepared?.distances() ??
    prepareMovementGround({ staging, schedule });
  const table = preparePairTable(ground.open(pieces), [], [], ground.pairs);
  const known = createPairTable<IAutoMovieResolvedClearance[]>();
  const near = staging.staging.clearance?.tolerance ?? staging.staging.tolerance.distance;
  const required = new Set<number>();
  const windows = new Map<number, IAutoMovieMotionInterval>();
  for (const one of clearances) {
    if (one.interval.end < interval.start || one.interval.start > interval.end)
      continue;
    // A bracket can discharge the reporting obligation without proving
    // separation. Even a second, clear row must not hide such a reading.
    if (separated && one.statement >= 0 && (
      one.answer !== "clear" || one.least === null || !(one.least > one.gap + near) ||
      one.missing !== null || (one.worst !== null &&
        (one.worst < Math.max(interval.start, one.interval.start) ||
        one.worst > Math.min(interval.end, one.interval.end)))
    )) required.add(one.statement);
    known.getOrCreate(one, () => []).push(one);
  }
  for (const row of known.values)
    if (row.length > 1) row.sort((a, b) => a.interval.start - b.interval.start);

  const asked = createPairTable<{ pair: Pair; times: IAutoMovieMotionInterval[] }>();
  for (const part of table.times) {
    const start = Math.max(part.start, interval.start);
    const end = Math.min(part.end, interval.end);
    if (start > end || (start === end &&
      interval.start < interval.end))
      continue;
    const { units, lawOf, candidates } = table.during(part);
    const others = candidates?.();
    for (let i = 0; i < units.length; ++i) {
      const a = units[i]!;
      const row = others?.(i);
      for (let k = row ? 0 : i + 1; k < (row?.length ?? units.length); ++k) {
        const j = row ? row[k]! : k;
        if (j <= i) continue;
        const b = units[j]!;
        const law = lawOf(a, b);
        if (!law || typeof law === "string" || law.type !== "clear") continue;
        const pair = { a, b, statement: law.statement, gap: law.gap };
        const entry = asked.getOrCreate(pair, () => ({ pair, times: [] }));
        if (entry.times.length === 0) {
          entry.times.push({ start, end });
          continue;
        }
        const last = entry.times.at(-1)!;
        if (last.end < start) entry.times.push({ start, end });
        else if (last.end < end)
          entry.times[entry.times.length -
          1] = { start: last.start, end };
      }
    }
  }
  for (const { pair, times } of asked.values) {
    // Only an actual request can establish separation. Check both link
    // numbers and the margin for every effective pair over the whole law.
    if (separated && pair.statement >= 0 && !required.has(pair.statement)) {
      const whole = windows.get(pair.statement) ?? statementInterval(staging.statements[pair.statement]!, schedule);
      if (whole && whole.start < whole.end && times.length === 1 &&
        times[0]!.start === whole.start && times[0]!.end === whole.end) {
        windows.set(pair.statement, whole);
        separated.add(pair.statement);
      } else required.add(pair.statement);
    }
    const row = known.get(pair) ?? [];
    let first = 0;
    for (const time of times) {
      while (first < row.length && row[first]!.interval.end < time.start)
        ++first;
      let from = time.start;
      let met = false;
      for (let i = first; i < row.length; ++i) {
        const one = row[i]!;
        if (one.interval.start > time.end) break;
        if (one.interval.end < from) continue;
        met = true;
        // A breach is reported by its bracket alone. The rest of the
        // measurement need not have separate entries for clear distances.
        if (one.answer === "below") {
          from = time.end;
          break;
        }
        if (from < one.interval.start) {
          required.add(pair.statement);
          missing(pair, { start: from, end: one.interval.start });
        }
        from = Math.max(from, one.interval.end);
        if (from >= time.end) break;
      }
      if (!met || from < time.end) {
        required.add(pair.statement);
        missing(pair, { start: from, end: time.end });
      }
    }
  }
  if (separated) for (const statement of required) separated.delete(statement);
}

type Pair = Pick<IAutoMovieResolvedClearance, "a" | "b" | "statement" | "gap">;

/** Numeric trie keyed by canonicalized `(statement, first.body, first.link, last.body, last.link, gap)`. */
function createPairTable<Value>(): {
  readonly values: Value[];
  get: (pair: Pair) => Value | undefined;
  getOrCreate: (pair: Pair, create: () => Value) => Value;
} {
  interface INode {
    next?: Map<number, INode>;
    value?: Value;
  }
  const root: Map<number, INode> = new Map();
  const values: Value[] = [];
  const stepGet = (
    map: Map<number, INode> | undefined,
    key: number,
  ): INode | undefined => map?.get(key);
  const stepSet = (map: Map<number, INode>, key: number): INode => {
    let node: INode | undefined = map.get(key);
    if (node === undefined) {
      node = {};
      map.set(key, node);
    }
    return node;
  };
  return {
    values,
    get: ({ a, b, statement, gap }) => {
      const [first, last] = a.body < b.body || (a.body === b.body && a.link <= b.link)
        ? [a, b]
        : [b, a];
      let node = stepGet(root, statement);
      node = stepGet(node?.next, first.body);
      node = stepGet(node?.next, first.link);
      node = stepGet(node?.next, last.body);
      node = stepGet(node?.next, last.link);
      node = stepGet(node?.next, gap);
      return node?.value;
    },
    getOrCreate: ({ a, b, statement, gap }, create) => {
      const [first, last] = a.body < b.body || (a.body === b.body && a.link <= b.link)
        ? [a, b]
        : [b, a];
      let node = stepSet(root, statement);
      node = stepSet(node.next ??= new Map(), first.body);
      node = stepSet(node.next ??= new Map(), first.link);
      node = stepSet(node.next ??= new Map(), last.body);
      node = stepSet(node.next ??= new Map(), last.link);
      node = stepSet(node.next ??= new Map(), gap);
      if (node.value === undefined) {
        node.value = create();
        values.push(node.value);
      }
      return node.value;
    },
  };
}
