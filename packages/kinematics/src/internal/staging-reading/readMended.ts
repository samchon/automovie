import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

import { locateDeclared } from "./locateDeclared";
import { mendText } from "./mendText";
import { orderFindings } from "./orderFindings";

/**
 * Read a declaration, and where a part of it cannot be read, read it again without that part
 * until the rest is whole.
 *
 * All faults of one reading are mended together. Where a change lies inside of another one,
 * only the outer one is made. A fault that it leaves is found by the next reading and told
 * once, with what is done about it then. What hung on a part that was left out is a fault of
 * the next reading and names that part as its cause. Each reading takes something away or
 * writes a place that was not written before, so there is a last one. A declaration without a
 * fault is read once.
 */
export function readMended<Text extends object, Value>(
  declared: Text,
  { read, isLeft, propose, order }: IManner<Text, Value>,
): IMended<Value> {
  const found: Map<string, Reading.IReadingFinding> = new Map<string, Reading.IReadingFinding>();
  const leftOut: Reading.ReadingPath[] = [];
  let locate: (segments: Reading.ReadingPath) => Reading.ReadingPath = (segments) => segments;
  const lost: Map<string, Reading.IReadingFinding> = new Map<string, Reading.IReadingFinding>();
  const done: Set<string> = new Set<string>();
  let text: Text = declared;
  for (;;) {
    const { report, value } = read(text);
    if (report.errors.length === 0) return close(value, report);
    const faults: readonly (readonly [Reading.IReadingFinding, Reading.IReadingRemedy | undefined])[] = orderFindings(report.errors, text, order).map(
      (finding) => [
        finding,
        [report.remedies.get(finding) ?? [], propose(text, finding)].flat().find(
          (one: Reading.IReadingRemedy): boolean => done.has(keyOf(one)) === false,
        ),
      ],
    );
    const ended: boolean = faults.some(
      ([, remedy]): boolean => remedy === undefined,
    );
    const asked: readonly Reading.IReadingRemedy[] = faults.flatMap(
      ([, remedy]): readonly Reading.IReadingRemedy[] => (remedy === undefined
        ? []
        : [remedy]),
    );
    const remedies: readonly Reading.IReadingRemedy[] = asked.filter(
      (inner): boolean =>
        asked.every((outer): boolean => isInside(inner.at, outer.at) === false),
    );
    const remedySet: ReadonlySet<Reading.IReadingRemedy> = new Set(remedies);
    for (const [finding, asks] of faults) {
      const remedy: Reading.IReadingRemedy | undefined = asks !== undefined && remedySet.has(asks)
        ? asks
        : undefined;
      const told: Reading.IReadingFinding = {
        ...place(finding),
        ...causeOf(finding),
        reason: remedy === undefined
          ? finding.reason
          : `${finding.reason} ${describe(remedy)}`,
      };
      found.set(
        `${told.kind}|${pathKey(told.segments)}|${finding.reason}`,
        told,
      );
      const id: unknown = remedy === undefined || "to" in remedy
        ? undefined
        : idOf(remedy.at);
      if (typeof id === "string" && lost.has(id) === false) lost.set(id, told);
    }
    if (ended) return close(null, report);
    const gone: readonly Reading.ReadingPath[] = remedies.flatMap(
      (one): readonly Reading.ReadingPath[] => ("to" in one
        ? []
        : [locate(one.at)]),
    );
    remedies.forEach(
      (one: Reading.IReadingRemedy): void => void done.add(keyOf(one)),
    );
    const seenGone: Set<string> = new Set<string>();
    const uniqueGone: Reading.ReadingPath[] = [];
    for (let i: number = 0; i < gone.length; ++i) {
      const one: Reading.ReadingPath = gone[i]!;
      const k: string = pathKey(one);
      if (!seenGone.has(k)) {
        seenGone.add(k);
        uniqueGone.push(one);
      }
    }
    text = mendText(text, remedies);
    if (uniqueGone.length > 0) {
      for (let i: number = 0; i < uniqueGone.length; ++i)
        leftOut.push(uniqueGone[i]!);
      locate = locateDeclared.prepare(leftOut);
    }
    if (isLeft(text) === false) return close(null, report);
  }

  function close(
    value: Value | null,
    { told, warnings: noted }: Reading.IReadingReport,
  ): IMended<Value> {
    const mended: readonly Reading.IReadingFinding[] = Array.from(
      found.values(),
    );
    const isWarning = ({ severity }: Reading.IReadingFinding): boolean => severity ===
      "warning";
    return {
      value,
      leftOut,
      errors: orderFindings(
        [
          ...mended.filter((one): boolean => isWarning(one) === false),
          ...told.map(place),
        ],
        declared,
        order,
      ),
      warnings: orderFindings(
        [...mended.filter(isWarning), ...noted.map(place)],
        declared,
        order,
      ),
    };
  }

  function place(finding: Reading.IReadingFinding): Reading.IReadingFinding {
    return leftOut.length === 0
      ? finding
      : { ...finding, segments: locate(finding.segments) };
  }

  /** The same place can be left out once and written once. */
  function keyOf(remedy: Reading.IReadingRemedy): string {
    return `${"to" in remedy ? "1" : "0"}|${pathKey(locate(remedy.at))}`;
  }

  /** What was left out before and is named here. */
  function causeOf(
    { kind, value }: Reading.IReadingFinding,
  ): Pick<Reading.IReadingFinding, "causes"> {
    if (kind !== "reference" || typeof value !== "string") return {};
    const cause: Reading.IReadingFinding | undefined = value.split("/").flatMap(
      (id: string): readonly Reading.IReadingFinding[] => (lost.has(id)
        ? [lost.get(id)!]
        : []),
    )[0];
    return cause === undefined ? {} : { causes: [cause] };
  }

  function describe(remedy: Reading.IReadingRemedy): string {
    if (remedy.note !== undefined) return remedy.note;
    if ("to" in remedy) return `It is read as ${JSON.stringify(remedy.to)}.`;
    const last: string | number | undefined = remedy.at[remedy.at.length - 1];
    if (typeof last === "string") return `It is read without "${last}".`;
    const id: unknown = idOf(remedy.at);
    return typeof id === "string"
      ? `"${id}" is left out.`
      : "This entry is left out.";
  }

  /** The id of an entry, if it has one. */
  function idOf(at: Reading.ReadingPath): unknown {
    return at.concat("id").reduce((value: unknown, segment): unknown =>
      (typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>)[segment] : undefined), text);
  }
}

/** What one reading of a text gives. Its value counts only when the report has no error. */
interface IRead<Value> {
  readonly report: Reading.IReadingReport;
  readonly value: Value;
}

/** How declarations of one kind are read and mended. */
interface IManner<Text extends object, Value> {
  /** Read a text as it stands. */
  readonly read: (text: Text) => IRead<Value>;

  /** Whether a mended text still has something to read. */
  readonly isLeft: (text: Text) => boolean;

  /** What can be done about a fault, from what takes the least away to what takes the most. */
  readonly propose: (
    text: Text,
    finding: Reading.IReadingFinding,
  ) => readonly Reading.IReadingRemedy[];

  /** The fields in the order in which their findings are told. */
  readonly order: readonly string[];
}

/** The last reading, with everything that was found on the way to it. */
interface IMended<Value> {
  /** `null` when nothing was left that could be read. */
  readonly value: Value | null;

  /** What differs from the declaration, in its order and at its places. */
  readonly errors: readonly Reading.IReadingFinding[];

  /** What does not. */
  readonly warnings: readonly Reading.IReadingFinding[];

  /** The places of the declaration that were not read. */
  readonly leftOut: readonly Reading.ReadingPath[];
}

/** Whether a place lies inside of another one and is not that one. */
function isInside(
  at: Reading.ReadingPath,
  outer: Reading.ReadingPath,
): boolean {
  return at.length > outer.length &&
    outer.every((
    segment,
    index: number,
  ): boolean => segment === at[index]);
}

/** Collision-free string key for a reading path without JSON serialization. */
function pathKey(path: Reading.ReadingPath): string {
  let key: string = "";
  for (let i: number = 0; i < path.length; ++i) {
    const segment: string | number = path[i]!;
    key += typeof segment === "number"
      ? `#${segment}/`
      : `s${segment.length}:${segment}/`;
  }
  return key;
}
