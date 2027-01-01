import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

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
  const found: Map<string, AutoMovieGeometryRigReadingOperations.IReadingFinding> = new Map<string, AutoMovieGeometryRigReadingOperations.IReadingFinding>();
  const leftOut: AutoMovieGeometryRigReadingOperations.ReadingPath[] = [];
  let locate: (segments: AutoMovieGeometryRigReadingOperations.ReadingPath) => AutoMovieGeometryRigReadingOperations.ReadingPath = (segments) => segments;
  const lost: Map<string, AutoMovieGeometryRigReadingOperations.IReadingFinding> = new Map<string, AutoMovieGeometryRigReadingOperations.IReadingFinding>();
  const done: Set<string> = new Set<string>();
  let text: Text = declared;
  for (;;) {
    const { report, value } = read(text);
    if (report.errors.length === 0) return close(value, report);
    const faults: readonly (readonly [AutoMovieGeometryRigReadingOperations.IReadingFinding, AutoMovieGeometryRigReadingOperations.IReadingRemedy | undefined])[] = orderFindings(report.errors, text, order).map(
      (finding) => [
        finding,
        [report.remedies.get(finding) ?? [], propose(text, finding)].flat().find(
          (one: AutoMovieGeometryRigReadingOperations.IReadingRemedy): boolean => done.has(keyOf(one)) === false,
        ),
      ],
    );
    const ended: boolean = faults.some(
      ([, remedy]): boolean => remedy === undefined,
    );
    const asked: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] = faults.flatMap(
      ([, remedy]): readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] => (remedy === undefined
        ? []
        : [remedy]),
    );
    const remedies: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] = asked.filter(
      (inner): boolean =>
        asked.every((outer): boolean => isInside(inner.at, outer.at) === false),
    );
    const remedySet: ReadonlySet<AutoMovieGeometryRigReadingOperations.IReadingRemedy> = new Set(remedies);
    for (const [finding, asks] of faults) {
      const remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy | undefined = asks !== undefined && remedySet.has(asks)
        ? asks
        : undefined;
      const told: AutoMovieGeometryRigReadingOperations.IReadingFinding = {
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
    const gone: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] = remedies.flatMap(
      (one): readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] => ("to" in one || !present(one.at)
        ? []
        : [locate(one.at)]),
    );
    const previousSize = done.size;
    remedies.forEach(
      (one: AutoMovieGeometryRigReadingOperations.IReadingRemedy): void => void done.add(keyOf(one)),
    );
    const seenGone: Set<string> = new Set<string>();
    const uniqueGone: AutoMovieGeometryRigReadingOperations.ReadingPath[] = [];
    for (let i: number = 0; i < gone.length; ++i) {
      const one: AutoMovieGeometryRigReadingOperations.ReadingPath = gone[i]!;
      const k: string = pathKey(one);
      if (!seenGone.has(k)) {
        seenGone.add(k);
        uniqueGone.push(one);
      }
    }
    const mended: Text = mendText(text, remedies);
    // Each remedy consumes a distinct operation at an original address. Even when a
    // generated child is absent, the next reading may still omit its owning statement.
    if (done.size === previousSize) return close(null, report);
    if (mended === text) continue;
    text = mended;
    if (uniqueGone.length > 0) {
      for (let i: number = 0; i < uniqueGone.length; ++i)
        leftOut.push(uniqueGone[i]!);
      locate = locateDeclared.prepare(leftOut);
    }
    if (isLeft(text) === false) return close(null, report);
  }

  function close(
    value: Value | null,
    { told, warnings: noted }: AutoMovieGeometryRigReadingOperations.IReadingReport,
  ): IMended<Value> {
    const mended: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[] = Array.from(
      found.values(),
    );
    const isWarning = ({ severity }: AutoMovieGeometryRigReadingOperations.IReadingFinding): boolean => severity ===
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

  function place(finding: AutoMovieGeometryRigReadingOperations.IReadingFinding): AutoMovieGeometryRigReadingOperations.IReadingFinding {
    return leftOut.length === 0
      ? finding
      : { ...finding, segments: locate(finding.segments) };
  }

  /** A change elsewhere in the same reading cannot remove a missing child. */
  function present(at: AutoMovieGeometryRigReadingOperations.ReadingPath): boolean {
    let parent: unknown = text;
    for (const segment of at) {
      if (parent === null || typeof parent !== "object" || !Object.hasOwn(parent, segment)) return false;
      parent = (parent as Readonly<Record<string, unknown>>)[segment];
    }
    return true;
  }

  /** The same place can be left out once and written once. */
  function keyOf(remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy): string {
    return `${"to" in remedy ? "1" : "0"}|${pathKey(locate(remedy.at))}`;
  }

  /** What was left out before and is named here. */
  function causeOf(
    { kind, value }: AutoMovieGeometryRigReadingOperations.IReadingFinding,
  ): Pick<AutoMovieGeometryRigReadingOperations.IReadingFinding, "causes"> {
    if (kind !== "reference" || typeof value !== "string") return {};
    const cause: AutoMovieGeometryRigReadingOperations.IReadingFinding | undefined = value.split("/").flatMap(
      (id: string): readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[] => (lost.has(id)
        ? [lost.get(id)!]
        : []),
    )[0];
    return cause === undefined ? {} : { causes: [cause] };
  }

  function describe(remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy): string {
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
  function idOf(at: AutoMovieGeometryRigReadingOperations.ReadingPath): unknown {
    return at.concat("id").reduce((value: unknown, segment): unknown =>
      (typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>)[segment] : undefined), text);
  }
}

/** What one reading of a text gives. Its value counts only when the report has no error. */
interface IRead<Value> {
  readonly report: AutoMovieGeometryRigReadingOperations.IReadingReport;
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
    finding: AutoMovieGeometryRigReadingOperations.IReadingFinding,
  ) => readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[];

  /** The fields in the order in which their findings are told. */
  readonly order: readonly string[];
}

/** The last reading, with everything that was found on the way to it. */
interface IMended<Value> {
  /** `null` when nothing was left that could be read. */
  readonly value: Value | null;

  /** What differs from the declaration, in its order and at its places. */
  readonly errors: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[];

  /** What does not. */
  readonly warnings: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[];

  /** The places of the declaration that were not read. */
  readonly leftOut: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[];
}

/** Whether a place lies inside of another one and is not that one. */
function isInside(
  at: AutoMovieGeometryRigReadingOperations.ReadingPath,
  outer: AutoMovieGeometryRigReadingOperations.ReadingPath,
): boolean {
  return at.length > outer.length &&
    outer.every((
    segment,
    index: number,
  ): boolean => segment === at[index]);
}

/** Collision-free string key for a reading path without JSON serialization. */
function pathKey(path: AutoMovieGeometryRigReadingOperations.ReadingPath): string {
  let key: string = "";
  for (let i: number = 0; i < path.length; ++i) {
    const segment: string | number = path[i]!;
    key += typeof segment === "number"
      ? `#${segment}/`
      : `s${segment.length}:${segment}/`;
  }
  return key;
}
