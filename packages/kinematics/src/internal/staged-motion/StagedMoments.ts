import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantReference,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";
import { readMoment } from "../staging-reading/readMoment";

/** A moment that the motion states. */
interface IStated {
  readonly statement: IAutoMovieStagingAddress;
  readonly second: number | null;
}

/** The seconds of the moments that a reader of a written motion names. */
export class StagedMoments {
  /** The second of each named moment, by its number. */
  public readonly seconds: number[] = [];

  private readonly stated: Readonly<Record<"instant" | "begin" | "end", readonly IStated[]>>;

  /** The last pass of each cycle that the motion tells of, by the id of the cycle. */
  private readonly passes: Map<string, number> = new Map();

  public constructor(
    private readonly motion: IAutoMovieStagedMotion,
    private readonly report: Reading.IReadingReport,
  ) {
    const instants: ReadonlySet<string> = new Set(
      motion.instants.map(({ statement }) => addressKey(statement)),
    );
    const [begins, ends]: readonly [Map<string, IStated>, Map<string, IStated>] = [
      new Map(),
      new Map(),
    ];
    for (const { kind, statement, second } of motion.events) {
      const key: string = addressKey(statement);
      if (
        kind === "impact" ||
        kind === "instant" ||
        statement.path.length === 0 ||
        instants.has(key)
      )
        continue;
      // A statement that changes a body has two events of one kind, the first at its begin.
      const edges: Map<string, IStated> = kind === "end" || (kind === "change" && begins.has(key))
        ? ends
        : begins;
      if (!edges.has(key)) edges.set(key, { statement, second });
    }
    this.stated =
      { instant: motion.instants, begin: [...begins.values()], end: [...ends.values()] };
    for (
      const { statement: { path, passes } } of
      [...motion.instants, ...motion.events, ...motion.relations]
    )
      if (passes.length > 0)
        this.passes.set(path[0]!, Math.max(this.passes.get(path[0]!) ?? 0, passes[0]!));
  }

  /**
   * Give a moment its number, or -1 with the fault in the report. One outside the motion is
   * the nearest second of it, which the report tells too.
   */
  public number(
    reference: IAutoMovieInstantReference,
    segments: Reading.ReadingPath,
  ): number {
    const second: number | null = this.find(readMoment(reference), segments);
    if (second === null) return -1;
    const { start, end } = this.motion.interval;
    const near: number = Math.min(Math.max(second, start), end);
    if (near !== second)
      Reading.addFinding(this.report, {
        kind: "range", segments, value: second, expected: `A second from ${start} to ${end}`,
        reason: `The moment lies at ${second} s, outside the motion. ${near} s is taken.`, fix: "Name a moment of the motion.",
      });
    return this.seconds.push(near) - 1;
  }

  private find(
    reference: AutoMovieResolvedNumbers<IAutoMovieInstantReference>,
    segments: Reading.ReadingPath,
  ): number | null {
    if (reference.type === "between") {
      const from: number | null = this.find(reference.from, [
        ...segments,
        "from",
      ]);
      const to: number | null = this.find(reference.to, [...segments, "to"]);
      if (reference.of !== undefined && !Reading.checkNumber(this.report, [...segments, "of"], reference.of, { above: 0 }))
        return null;
      Reading.checkNumber(this.report, [...segments, "share"], reference.share, {
        least: 0,
        most: 1,
      });
      const share: number = reference.share > 0
        ? Math.min(reference.share, 1)
        : 0;
      return from !== null && to !== null ? from + share * (to - from) : null;
    }
    const { later } = reference;
    if (later !== undefined)
      Reading.addFinding(this.report, {
        kind: "unsupported", segments: [...segments, "later"], value: later, expected: "A pass",
        reason: "A reader of a motion stands in no pass of a cycle, so none is later than its own. It is counted from the first pass.",
        fix: "State the pass itself.",
      });
    const [field, name, kind] = reference.type === "instant"
      ? (["id", reference.id, "instant"] as const)
      : (["statement", reference.statement, reference.side] as const);
    const known: readonly IStated[] = this.stated[kind];
    const find = (pass: number | undefined): IStated | undefined => known.find(
      ({ statement }) => this.names(statement, name.split("/"), pass),
    );
    const found: IStated | undefined = find(reference.pass ?? later) ??
      (later === undefined ? undefined : find(undefined));
    if (!found) {
      const what: string = kind === "instant"
        ? "an instant of the motion"
        : `a statement of which the motion tells the ${kind}`;
      Reading.refuseName(
        this.report,
        [...segments, field],
        name,
        what,
        new Set(
          known.map(({ statement: { path, passes } }) =>
            path.slice(Math.min(passes.length, 1)).join("/"),
          ),
        ),
      );
      return null;
    }
    if (found.second !== null) return found.second + (reference.offset ?? 0);
    this.refuse(
      [...segments, field],
      name,
      "An instant that comes",
      `"${name}" never comes in this motion.`,
      "Name a moment of the motion.",
    );
    return null;
  }

  /** Whether a name with a pass means a statement, as seen from outside of all cycles. */
  private names(
    { path, passes }: IAutoMovieStagingAddress,
    steps: readonly string[],
    pass: number | undefined,
  ): boolean {
    const own: readonly string[] = pass === undefined ? path : path.slice(1);
    if (
      own.length !== steps.length ||
      !own.every((id, index) => id === steps[index])
    )
      return false;
    if (pass === undefined) return passes.length === 0;
    return passes.length === 1 &&
      passes[0] === (pass < 0 ? this.passes.get(path[0]!)! + 1 + pass : pass);
  }

  private refuse(
    segments: Reading.ReadingPath,
    value: number | string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    Reading.addFinding(this.report, {
      kind: "reference",
      segments,
      value,
      expected,
      reason,
      fix,
    });
  }
}
