import { AutoMovieEngineText } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { AutoMovieMotionHumanVerdicts } from "./AutoMovieMotionHumanVerdicts";

/**
 * The verdict report of a performance as the shared inspection findings and
 * coverage of a capture or a delivery.
 *
 * A finding's identity is its bound (`check` is `human-<bound>` and `code`
 * `<bound>-exceeded`, `human-timing` and `timing-faulty` for the schedule), the
 * performer's subject or the pair's `a+b` as its key, and the performer's
 * entity path or both paths of a pair. The action and its occurrence stay in
 * the message, so a repair that moves the worst reading into another action
 * keeps the finding. A bound read once per unsolved span (`skate`, `loose`,
 * `afloat`, `unloaded`) keeps its worst reading; the `timing` faults of one
 * performer are one finding whose rank is their count.
 *
 * ```ts
 * const { findings, coverage } =
 *   AutoMovieMotionHumanVerdictInspection.read({
 *     performance,
 *     paths: { a: "film.performers[0]" },
 *   });
 * ```
 */
export namespace AutoMovieMotionHumanVerdictInspection {
  /**
   * Map an existing verdict report to shared inspection findings and coverage.
   *
   * @param report The report.
   * @param performers The report's performers in order, with authored paths.
   * @param start The performance second the film's first frame shows: each
   *   reading's second is reported less it, on the film's clock; 0 when absent.
   *   The schedule's timing faults carry no reading's second and are kept as
   *   they are.
   * @returns The findings and coverage of one inspection packet.
   */
  export function fromReport(
    report: IAutoMovieMotionHumanVerdicts.IReport,
    performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[],
    start: number = 0,
  ): Packet {
    return inspectHumanVerdictReport(
      start === 0
        ? report
        : {
            ...report,
            findings: report.findings.map(
              (
                finding: IAutoMovieMotionHumanVerdicts.IFinding,
              ): IAutoMovieMotionHumanVerdicts.IFinding =>
                finding.check === "timing"
                  ? finding
                  : { ...finding, seconds: finding.seconds - start },
            ),
          },
      performers,
    );
  }

  /**
   * Read a performance and its authored paths as an inspection packet.
   *
   * A film that shows part of its performance (`start`, `end`) is judged on
   * the frames it shows: every bound is read over that window as a film of its
   * own (`AutoMovieMotionHumanVerdicts.read`'s span), so a bound that keeps
   * one worst reading takes the worst inside the window and a worse lead-in
   * reading hides nothing the film shows, and each reading is reported on the
   * film's clock.
   *
   * @param source The performance, the film's entity path of each performer
   *   and the window the film shows.
   * @returns The findings and coverage rows of one inspection packet.
   * @throws {Error} When a performer has no path.
   * @throws {AutoMovieMotionHumanRefusal} When the window does not lie within
   *   the performance or ends before it starts.
   */
  export function read(source: IAutoMovieMotionHumanVerdicts.ISource): Packet {
    const start: number = source.start ?? 0;
    return fromReport(
      AutoMovieMotionHumanVerdicts.read(
        source.performance,
        24,
        source.start === undefined && source.end === undefined
          ? undefined
          : {
              from: start,
              to: source.end ?? source.performance.duration,
            },
      ),
      source.performance.performers.map(
        (
          person: IAutoMovieMotionHumanPerformer,
        ): IAutoMovieMotionHumanVerdicts.IPerformer => ({
          subject: person.subject,
          path: pathOf(source.paths, person.subject),
          airborne: AutoMovieMotionHumanVerdicts.airborne(
            source.performance,
            person.subject,
          ),
        }),
      ),
      start,
    );
  }
}

/*
 * The bounds one performer is read on, in report order, and whether a performer
 * the floor does not carry is not read on it.
 */
const BOUNDS: readonly { bound: string; floored: boolean }[] = [
  { bound: "tangle", floored: false },
  { bound: "floor", floored: true },
  { bound: "slip", floored: true },
  { bound: "lift", floored: true },
  { bound: "jump", floored: false },
  { bound: "reversal", floored: false },
  { bound: "speed", floored: false },
  { bound: "balance", floored: true },
  { bound: "skate", floored: true },
  { bound: "loose", floored: true },
  { bound: "afloat", floored: true },
  { bound: "statics", floored: true },
  { bound: "range", floored: false },
  { bound: "unloaded", floored: true },
  { bound: "turn", floored: false },
  { bound: "timing", floored: false },
];

/*
 * Each bound's unit, as its audit owner reads it.
 */
const UNITS: Readonly<Record<string, string>> = {
  tangle: "m",
  floor: "m",
  slip: "m",
  lift: "m",
  jump: "m",
  reversal: "m",
  speed: "m/s",
  balance: "m",
  skate: "m/s",
  loose: "m/s",
  afloat: "m",
  statics: "m",
  range: "deg",
  unloaded: "deg",
  turn: "deg",
  partner: "m",
  timing: "faults",
};

/*
 * Map a verdict report to shared findings and coverage.
 *
 * Each performer is covered on its sixteen bounds, a pair on `partner`; the
 * nine bounds the floor does not carry are `excluded` for a performer who swims
 * or climbs a ladder.
 * Parameter report: The report.
 * Parameter performers: The report's performers in its order.
 * Returns: The findings and the coverage rows of one inspection packet.
 * When a finding names a performer or a pair not given.
 */
function inspectHumanVerdictReport(
  report: IAutoMovieMotionHumanVerdicts.IReport,
  performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[],
): Packet {
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  for (let i: number = 0; i < performers.length; i++) {
    const person: IAutoMovieMotionHumanVerdicts.IPerformer = performers[i]!;
    for (const { bound, floored } of BOUNDS)
      coverage.push(
        person.airborne && floored
          ? {
              check: `human-${bound}`,
              key: person.subject,
              required: false,
              success: false,
              type: "excluded",
              reason: `The ${bound} bound reads a body the floor carries, and this performer swims or climbs a ladder.`,
            }
          : {
              check: `human-${bound}`,
              key: person.subject,
              required: true,
              success: true,
            },
      );
    for (let j: number = i + 1; j < performers.length; j++) {
      const other: IAutoMovieMotionHumanVerdicts.IPerformer = performers[j]!;
      const key: string = `${person.subject}+${other.subject}`;
      coverage.push({
        check: "human-partner",
        key,
        required: true,
        success: true,
      });
    }
  }

  // The performers a finding names: one, or the two of a pair in their order.
  function paths(subject: string): readonly string[] | undefined {
    for (let i: number = 0; i < performers.length; i++) {
      const person: IAutoMovieMotionHumanVerdicts.IPerformer = performers[i]!;
      if (person.subject === subject) return [person.path];
      for (let j: number = i + 1; j < performers.length; j++)
        if (`${person.subject}+${performers[j]!.subject}` === subject)
          return [person.path, performers[j]!.path].sort(
            AutoMovieEngineText.compareCodeUnits,
          );
    }
    return undefined;
  }
  const groups: IGroup[] = [];
  for (const finding of report.findings) {
    const named: readonly string[] | undefined = paths(finding.subject);
    if (named === undefined)
      throw new Error(
        `The verdict on ${finding.subject} names no performer or pair given.`,
      );
    const group: IGroup | undefined = groups.find(
      ({ worst }: IGroup): boolean =>
        worst.check === finding.check && worst.subject === finding.subject,
    );
    if (group === undefined)
      groups.push({
        paths: named,
        worst: finding,
        faults: finding.check === "timing" ? [finding.where] : [],
      });
    else if (finding.check === "timing") group.faults.push(finding.where);
    else if (
      finding.value > group.worst.value ||
      (finding.value === group.worst.value &&
        finding.seconds < group.worst.seconds)
    )
      group.worst = finding;
  }
  return {
    findings: groups.map(toFinding),
    coverage,
  };
}

/*
 * One collapsed bound as a finding of the shared type.
 */
function toFinding(group: IGroup): IAutoMovieInspectionDiagnostics.IFinding {
  const { worst } = group;
  const timing: boolean = worst.check === "timing";
  const unit: string = UNITS[worst.check]!;
  const rank: number = timing ? group.faults.length : worst.value;
  return {
    check: `human-${worst.check}`,
    key: worst.subject,
    code: `${worst.check}-${timing ? "faulty" : "exceeded"}`,
    paths: group.paths,
    category: "error",
    confidence: "confirmed",
    message: timing
      ? `${worst.subject} timing: ${group.faults.join("; ")}`
      : `${worst.subject}${place(worst)} ${worst.check} ${reading(worst.value, unit)} over ${reading(worst.limit, unit)} at ${worst.seconds.toFixed(3)} s (${worst.where})`,
    witness: {
      // A non-finite angle reads infinitely out of range; a rank is finite.
      rank: rank === Infinity ? Number.MAX_VALUE : rank,
      measurements: timing
        ? [{ name: "faults", value: rank, unit }]
        : [
            {
              name: worst.check,
              value: worst.value === Infinity ? "Infinity" : worst.value,
              limit: worst.limit,
              unit,
            },
            { name: "seconds", value: worst.seconds, unit: "s" },
          ],
    },
  };
}

/*
 * The action a finding lies in, as its message names it.
 */
function place(finding: IAutoMovieMotionHumanVerdicts.IFinding): string {
  return finding.act === "" ? "" : `.${finding.act}#${finding.instance}`;
}

/*
 * A reading with its unit, metres in millimetres.
 */
function reading(value: number, unit: string): string {
  return unit === "m"
    ? `${(value * 1000).toFixed(1)} mm`
    : `${value === Infinity ? "infinite" : value.toFixed(3)} ${unit}`;
}

/*
 * The entity path of one performer.
 */
function pathOf(
  paths: Readonly<Record<string, string>>,
  subject: string,
): string {
  const path: string | undefined = paths[subject];
  if (path === undefined)
    throw new Error(`The film gives no entity path for performer ${subject}.`);
  return path;
}

/** The alternatives of `Packet2`'s site. */
type Packet2 = "findings" | "coverage";

/** What a finding of the shared type holds before and after the collapse. */
type Packet = Pick<IAutoMovieInspectionDiagnostics, Packet2>;

/*
 * The readings of one bound of one performer or pair, collapsed to one.
 */
interface IGroup {
  /*
   * The paths the finding names.
   */
  paths: readonly string[];

  /*
   * The worst reading, or the first of the faults' reading for `timing`.
   */
  worst: IAutoMovieMotionHumanVerdicts.IFinding;

  /*
   * The faults of a `timing` bound; empty for every other.
   */
  faults: string[];
}
