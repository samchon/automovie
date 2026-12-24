import type { IReadingFinding } from "./IReadingFinding";
import type { IReadingRemedy } from "./IReadingRemedy";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { clampNumber } from "./clampNumber";
import { listRemedies } from "./listRemedies";
import { locateDeclared } from "./locateDeclared";
import { mendText } from "./mendText";
import { orderFindings } from "./orderFindings";

/** What one reading of a text gives. Its value counts only when the report has no error. */
interface IRead<Value> {
  readonly report: IReadingReport;
  readonly value: Value;
}

/** The last reading, with everything that was found on the way to it. */
interface IMended<Value> {
  /** `null` when nothing was left that could be read. */
  readonly value: Value | null;

  /** What differs from the declaration, in its order and at its places. */
  readonly errors: readonly IReadingFinding[];

  /** What does not. */
  readonly warnings: readonly IReadingFinding[];

  /** The places of the declaration that were not read. */
  readonly leftOut: readonly ReadingPath[];
}

/**
 * Read a declaration, and where a part of it cannot be read, read it again without that part
 * until the rest is whole.
 *
 * All faults of one reading are mended together. What hung on a part that was left out is a
 * fault of the next reading and names that part as its cause. Each reading takes something
 * away or writes a place that was not written before, so there is a last one. A declaration
 * without a fault is read once.
 *
 * @param isLeft Whether a mended text still has something to read.
 */
export function readMended<Text extends object, Value>(declared: Text, read: (text: Text) => IRead<Value>, isLeft: (text: Text) => boolean): IMended<Value> {
  const errors: IReadingFinding[] = [];
  const warnings: IReadingFinding[] = [];
  const leftOut: ReadingPath[] = [];
  const lost: Map<string, IReadingFinding> = new Map<string, IReadingFinding>();
  const done: Set<string> = new Set<string>();
  let text: Text = declared;
  for (;;) {
    const { report, value } = read(text);
    if (report.errors.length === 0) return close(value, report);
    const remedies: IReadingRemedy[] = [];
    let ended: boolean = false;
    for (const finding of orderFindings(report.errors)) {
      const remedy: IReadingRemedy | undefined = [
        report.remedies.get(finding), clampNumber(text, finding), ...listRemedies(text, finding.segments),
      ].find((one): one is IReadingRemedy => one !== undefined && one !== null && done.has(keyOf(one)) === false);
      const told: IReadingFinding = {
        ...place(finding), ...causeOf(finding), reason: remedy === undefined ? finding.reason : `${finding.reason} ${describe(remedy)}`,
      };
      (finding.severity === "warning" ? warnings : errors).push(told);
      if (remedy === undefined) ended = true;
      else {
        remedies.push(remedy);
        const id: unknown = "to" in remedy ? undefined : idOf(remedy.at);
        if (typeof id === "string" && lost.has(id) === false) lost.set(id, told);
      }
    }
    if (ended) return close(null, report);
    const gone: readonly ReadingPath[] = remedies.flatMap((one): readonly ReadingPath[] => ("to" in one ? [] : [locateDeclared(leftOut, one.at)]));
    remedies.forEach((one: IReadingRemedy): void => void done.add(keyOf(one)));
    const known: ReadonlySet<string> = new Set(gone.map((one): string => JSON.stringify(one)));
    text = mendText(text, remedies);
    leftOut.push(...Array.from(known, (one: string): ReadingPath => JSON.parse(one) as ReadingPath));
    if (isLeft(text) === false) return close(null, report);
  }

  function close(value: Value | null, { told, warnings: noted }: IReadingReport): IMended<Value> {
    return { value, leftOut, errors: orderFindings([...errors, ...told.map(place)]), warnings: orderFindings([...warnings, ...noted.map(place)]) };
  }

  function place(finding: IReadingFinding): IReadingFinding {
    return leftOut.length === 0 ? finding : { ...finding, segments: locateDeclared(leftOut, finding.segments) };
  }

  /** The same place can be left out once and written once. */
  function keyOf(remedy: IReadingRemedy): string {
    return JSON.stringify(["to" in remedy, locateDeclared(leftOut, remedy.at)]);
  }

  /** What was left out before and is named here. */
  function causeOf({ kind, value }: IReadingFinding): Pick<IReadingFinding, "causes"> {
    if (kind !== "reference" || typeof value !== "string") return {};
    const cause: IReadingFinding | undefined = value.split("/").flatMap((id: string): readonly IReadingFinding[] => (lost.has(id) ? [lost.get(id)!] : []))[0];
    return cause === undefined ? {} : { causes: [cause] };
  }

  function describe(remedy: IReadingRemedy): string {
    if ("to" in remedy) return `It is read as ${JSON.stringify(remedy.to)}.`;
    const last: string | number | undefined = remedy.at[remedy.at.length - 1];
    if (typeof last === "string") return `It is read without "${last}".`;
    const id: unknown = idOf(remedy.at);
    return typeof id === "string" ? `"${id}" is left out.` : "This entry is left out.";
  }

  /** The id of an entry, if it has one. */
  function idOf(at: ReadingPath): unknown {
    return at.concat("id").reduce((value: unknown, segment): unknown =>
      (typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>)[segment] : undefined), text);
  }
}
