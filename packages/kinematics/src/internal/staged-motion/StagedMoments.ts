import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantReference,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { readMoment } from "../staging-reading/readMoment";
import { indexMoments } from "./indexMoments";
import { passKey } from "./passKey";
import { settledReader } from "./settledReader";

/** The seconds of the moments that a reader of a written motion names. */
export class StagedMoments {
  /** The second of each named moment, by its number. */
  public readonly seconds: number[] = [];

  private index?: ReturnType<typeof indexMoments>;

  public constructor(
    private readonly motion: IAutoMovieStagedMotion,
    private readonly report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  ) {}

  /**
   * Give a moment its number, or -1 with the fault in the report. One outside the motion is
   * the nearest second of it, which the report tells too.
   */
  public number(
    reference: IAutoMovieInstantReference,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): number {
    const plain: Plain | null = readMoment(
      reference,
      segments,
      settledReader(this.report),
    );
    const second: number | null = plain && this.find(plain, segments);
    if (second === null) return -1;
    const { start, end } = this.motion.interval;
    const near: number = Math.min(Math.max(second, start), end);
    if (near !== second)
      AutoMovieGeometryRigReadingOperations.addFinding(this.report, {
        kind: "range", segments, value: second, expected: `A second from ${start} to ${end}`,
        reason: `The moment lies at ${second} s, outside the motion. ${near} s is taken.`, fix: "Name a moment of the motion.",
      });
    return this.seconds.push(near) - 1;
  }

  private find(
    reference: Plain,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): number | null {
    if (reference.type === "between") {
      const from: number | null = this.find(reference.from, [
        ...segments,
        "from",
      ]);
      const to: number | null = this.find(reference.to, [...segments, "to"]);
      if (
        reference.of !== undefined &&
        !AutoMovieGeometryRigReadingOperations.checkNumber(this.report, [...segments, "of"], reference.of, { above: 0 })
      )
        return null;
      AutoMovieGeometryRigReadingOperations.checkNumber(
        this.report,
        [...segments, "share"],
        reference.share,
        {
          least: 0,
          most: 1,
        },
      );
      const share: number = reference.share > 0
        ? Math.min(reference.share, 1)
        : 0;
      return from !== null && to !== null ? from + share * (to - from) : null;
    }
    const { later } = reference;
    if (later !== undefined)
      AutoMovieGeometryRigReadingOperations.addFinding(this.report, {
        kind: "unsupported", segments: [...segments, "later"], value: later, expected: "A pass",
        reason: "A reader of a motion stands in no pass of a cycle, so none is later than its own. It is counted from the first pass.",
        fix: "State the pass itself.",
      });
    const [field, name, kind] = reference.type === "instant"
      ? (["id", reference.id, "instant"] as const)
      : (["statement", reference.statement, reference.side] as const);
    this.index ??= indexMoments(this.motion);
    const index = this.index;
    const known = index[kind];
    const pass = reference.pass ?? later;
    const owner = pass === undefined
      ? undefined
      : ownerOf(index.owners, name);
    if (owner === null) {
      AutoMovieGeometryRigReadingOperations.addFinding(this.report, {
        kind: "ambiguous",
        segments: [...segments, field],
        value: name,
        expected: "A name in a single cycle",
        reason: `More than one cycle has "${name}", or what leads to it.`,
        fix: "Give the statements in different cycles distinct names.",
      });
      return null;
    }
    const number = pass !== undefined && pass < 0 && owner !== undefined
      ? index.last.get(owner)! + 1 + pass
      : pass;
    const times = known.get(name);
    let found = times?.get(passKey(owner, number));
    if (found === undefined && later !== undefined)
      found = times?.get(passKey());
    if (found === undefined) {
      const what: string = kind === "instant"
        ? "an instant of the motion"
        : `a statement of which the motion tells the ${kind}`;
      AutoMovieGeometryRigReadingOperations.refuseName(
        this.report,
        [...segments, field],
        name,
        what,
        new Set(known.keys()),
      );
      return null;
    }
    if (found !== null) return found + (reference.offset ?? 0);
    this.refuse(
      [...segments, field],
      name,
      "An instant that comes",
      `"${name}" never comes in this motion.`,
      "Name a moment of the motion.",
    );
    return null;
  }

  private refuse(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: number | string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(this.report, {
      kind: "reference",
      segments,
      value,
      expected,
      reason,
      fix,
    });
  }
}

/**
 * The cycle that has the first step of a name on its way through the groups, as in `findEntry`.
 * `null` when two have it, and `undefined` when none does.
 */
function ownerOf(
  owners: ReadonlyMap<string, string | null>,
  name: string,
): string | null | undefined {
  for (let end: number = name.indexOf("/"); end >= 0; end = name.indexOf("/", end + 1)) {
    const owner: string | null | undefined = owners.get(name.slice(0, end));
    if (owner !== undefined) return owner;
  }
  return owners.get(name);
}

/** A moment whose numbers are plain ones. */
type Plain = AutoMovieResolvedNumbers<IAutoMovieInstantReference>;
