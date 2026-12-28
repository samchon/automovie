import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { awayAt } from "../curve-writing/awayAt";
import { fadeCurve } from "../curve-writing/fadeCurve";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { restMotion } from "../frame-moving/restMotion";
import { startsAt } from "../frame-moving/startsAt";
import { holderLink } from "../frame-owners/holderLink";
import { isReleasedUntil } from "../joint-keeping/isReleasedUntil";
import { lengthOf } from "../least-work/lengthOf";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPieceChange } from "../piece-joining/IPieceChange";
import { findPieceChanges } from "../piece-joining/findPieceChanges";
import { isMovedOtherwise } from "../piece-joining/isMovedOtherwise";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { IRootSection } from "./IRootSection";
import { isSameSection } from "./isSameSection";
import { ledSections } from "./ledSections";
import { rootSections } from "./rootSections";

/**
 * Give a body one place at each second at which its holder changes.
 *
 * Both holds are met within their tolerances only, so the place that the one leaves and
 * the place that the other begins with differ by a little. The new hold begins at the
 * place that is there. The difference runs out until the next moment at which a statement
 * reads the body, so what is solved there keeps the exact hold. A place that nothing holds
 * keeps the difference, and so does a hold that was missed by more than its tolerance:
 * nothing glides into a hand that did not reach it.
 *
 * A base, a way or a mass that leads a root from there on is met alike. One that begins elsewhere by
 * more than the tolerance is a jump that was stated. It is played, and the writer of the motion
 * tells it.
 *
 * A run states a root in the world, so behind one the body comes back to its holder in the same way,
 * although no hold begins there. Where a release has ended, it goes back to its statements from wherever it
 * is, and its speed runs out with the difference.
 *
 * The entries are worked through in order of time, because each begins at what
 * the one before it has become. One whose curves are those of before, and whose
 * body and bearer came to its begin as before, keeps its answer.
 *
 * @param led Times in which a root has places of its own although no base states them.
 * @param last What was made last with the same staging and times. Absent, nothing.
 */
export function keepHolders(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  led: readonly IMovement.ILed[],
  last?: IMadeMovement.IKept,
): IAutoMovieStagingResult<IMadeMovement.IKept> {
  const {
    passes,
    staging,
    reads,
    demand,
    requests,
    schedule: { seconds },
  } = timed;
  const rawSections: readonly IRootSection[] = rootSections(timed, true);
  const sections: readonly IRootSection[] = ledSections(rawSections, led);
  const neededRoots: ReadonlySet<number> | null = (() => {
    if (demand === undefined) return null;
    const needed: Set<number> = new Set();
    const stack: number[] = [];
    for (const { unknown } of demand.unknowns) {
      if (unknown.root && !needed.has(unknown.body)) {
        needed.add(unknown.body);
        stack.push(unknown.body);
      }
    }
    while (stack.length > 0) {
      const body: number = stack.pop()!;
      for (let i: number = 0; i < sections.length; ++i) {
        const sec: IRootSection = sections[i]!;
        if (sec.body !== body || sec.holder === -1) continue;
        const bearer: number = holderLink(staging, body, sec.holder)?.body ?? -1;
        if (bearer >= 0 && !needed.has(bearer)) {
          needed.add(bearer);
          stack.push(bearer);
        }
      }
    }
    return needed;
  })();
  const all: IAutoMovieResolvedPieces[] = [...pieces];
  const givers: readonly (IRootSection | null)[] = pieces.map((entry) =>
    neededRoots !== null && !neededRoots.has(entry.body) ? null : giverOf(entry),
  );
  const inner: readonly (readonly IRootSection[])[] = pieces.map((entry) =>
    neededRoots !== null && !neededRoots.has(entry.body) ? [] : innerOf(entry),
  );
  const changes: Map<number, IPieceChange[]> = last === undefined
    ? new Map()
    : findPieceChanges(
        neededRoots === null
          ? last.given
          : last.given.filter(({ body }) => neededRoots.has(body)),
        neededRoots === null
          ? pieces
          : pieces.filter(({ body }) => neededRoots.has(body)),
      );
  const order: readonly number[] = [...pieces.keys()].sort(
    (a, b) =>
      pieces[a]!.interval.start - pieces[b]!.interval.start ||
      (givers[a]?.depth ?? 0) - (givers[b]?.depth ?? 0) ||
      a - b,
  );
  const lastIndex: Map<string, number> = new Map();
  const births = new Map<number, IMoving>();
  let bornAt: number | undefined;
  if (last !== undefined) {
    for (let i: number = 0; i < last.given.length; ++i) {
      const one: IAutoMovieResolvedPieces = last.given[i]!;
      const key: string = `${one.body}:${one.interval.start}:${one.interval.end}`;
      if (!lastIndex.has(key)) lastIndex.set(key, i);
    }
  }
  for (const index of order) {
    const entry: IAutoMovieResolvedPieces = pieces[index]!;
    if (neededRoots !== null && !neededRoots.has(entry.body)) continue;
    const old: number =
      last === undefined
        ? -1
        : (lastIndex.get(
            `${entry.body}:${entry.interval.start}:${entry.interval.end}`,
          ) ?? -1);
    const sameInner: boolean =
      old !== -1 &&
      last!.inner !== undefined &&
      last!.inner[old]!.length === inner[index]!.length &&
      inner[index]!.every((sec, k) => isSameSection(sec, last!.inner![old]![k]!));
    const met: IAutoMovieStagingResult<IAutoMovieResolvedPieces> =
      old !== -1 &&
      last!.given[old] === entry &&
      sameInner &&
      isKept(entry, givers[index]!, last!.sections[old]!)
        ? { success: true, value: last!.pieces[old]! }
        : meetAll(entry, givers[index]!, inner[index]!);
    if (!met.success) return met;
    all[index] = met.value;
    if (last === undefined) continue;
    const own: readonly IPieceChange[] | undefined = findPieceChanges(
      old === -1 ? [] : [last.pieces[old]!],
      [met.value],
    ).get(entry.body);
    if (own !== undefined)
      changes.set(entry.body, [...(changes.get(entry.body) ?? []), ...own]);
  }
  return {
    success: true,
    value: { given: pieces, sections: givers, inner, pieces: all },
  };

  /** Internal root-section transitions strictly inside an entry that share its holder. */
  function innerOf({
    body,
    interval: { start, end },
  }: IAutoMovieResolvedPieces): readonly IRootSection[] {
    return sections
      .filter(
        (one) =>
          one.body === body &&
          start < one.interval.start &&
          one.interval.start < end,
      )
      .sort((a, b) => a.interval.start - b.interval.start);
  }

  /** Bridge the entry's start seam and any internal section transitions within its holder. */
  function meetAll(
    entry: IAutoMovieResolvedPieces,
    section: IRootSection | null,
    inside: readonly IRootSection[],
  ): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
    let current: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = meet(
      entry,
      section,
    );
    if (!current.success || inside.length === 0) return current;
    for (const sec of inside) {
      const next: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = meetInner(
        current.value,
        sec,
      );
      if (!next.success) return next;
      current = next;
    }
    return current;
  }

  /** Smoothly bridge an internal section start inside a single-holder entry. */
  function meetInner(
    entry: IAutoMovieResolvedPieces,
    section: IRootSection,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
    const same: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = {
      success: true,
      value: entry,
    };
    const { body } = entry;
    const second: number = section.interval.start;
    if (entry.place === null || entry.attitude === null) return same;
    // A correction can already be continuous at the handover yet fade
    // afterwards. A complete relative lock reads the corrected arrival,
    // even when the two sections share a single world-space curve.
    if (typeof section.by === "number" && section.holder === entry.holder &&
      (entry.holder === section.by ||
        (entry.holder === -1 && holderLink(staging, body, section.by)?.body === -1))) {
      const kept = reads.statements[section.by]!.values.filter(({ of }) => of.type === "direction");
      const end = Math.min(section.interval.end, entry.interval.end);
      if (second < end && kept.length === 6 && kept.every(({ moment }) => seconds[moment] === second)) {
        const hold = (before: IAutoMovieStagedCurve): IAutoMovieStagedCurve => {
          const values = new Float64Array(before.width);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(before, second, "left", values);
          return overwriteCurve({
            before, kind: before.kind, curve: null, values,
            time: { start: second, end }, life: entry.interval,
          });
        };
        return { success: true, value: { ...entry, place: hold(entry.place), attitude: hold(entry.attitude) } };
      }
    }
    const place: IOffset = awayAt(entry.place, entry.place, second);
    const attitude: IOffset = awayAt(entry.attitude, entry.attitude, second);
    if (
      [place, attitude].every(({ values }) =>
        values.every((value) => value === 0),
      )
    )
      return same;
    const isLedSection: boolean =
      section.by === "base" &&
      rawSections.some(
        (one) =>
          one.body === body &&
          one.by === "rest" &&
          one.interval.start <= second &&
          second < one.interval.end,
      );
    const missed: boolean = isMissed(
      timed,
      section,
      place.values,
      attitude.values,
    );
    if (missed && typeof section.by !== "number" && !isLedSection) return same;
    const rest: boolean = section.by === "rest" || (missed && !isLedSection);
    const until: number = Math.min(
      entry.interval.end,
      rest ? section.interval.end : nextMoment(timed, section),
    );
    if (!(second < until)) return same;
    const added: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =
      passes.foldMotion({
        pieces: [entry],
        corrections: [
          {
            body,
            interval: { start: second, end: until },
            holder: entry.holder,
            place: runOut("place", place, second, until, rest, false),
            attitude: runOut("attitude", attitude, second, until, rest, false),
            coordinates: entry.coordinates.map(() => null),
            still: new Float64Array(entry.still.length),
          },
        ],
        demand: demand ?? null,
        tolerance: staging.staging.tolerance,
      });
    return added.success ? { success: true, value: added.value[0]! } : added;
  }

  /** What gives an entry its place from its begin on, or `null` for a part of what goes on there. */
  function giverOf({
    body,
    holder,
    interval: { start, end },
  }: IAutoMovieResolvedPieces): IRootSection | null {
    const own: readonly IRootSection[] = sections.filter(
      (one) => one.body === body,
    );
    const begun: IRootSection | undefined = own.find(
      ({ interval }) => interval.start === start,
    );
    if (begun !== undefined) return begun;
    const isBehindRun: boolean =
      holder !== -1 &&
      requests.some(({ members }) =>
        members.some(
          ({ part, to }) =>
            part.body === body && part.loose === null && seconds[to] === start,
        ),
      );
    const goesOn: IRootSection | undefined = own.find(
      (one) =>
        one.holder === holder &&
        one.interval.start < start &&
        start < one.interval.end,
    );
    return isBehindRun && goesOn !== undefined
      ? {
          ...goesOn,
          interval: { start, end: Math.min(end, goesOn.interval.end) },
        }
      : null;
  }

  /** Whether an entry begins at the place at which it began before. */
  function isKept(
    { body, holder, interval: { start } }: IAutoMovieResolvedPieces,
    section: IRootSection | null,
    before: IRootSection | null,
  ): boolean {
    if (section === null || before === null) return section === before;
    const bearer: number =
      holder === -1 ? -1 : (holderLink(staging, body, holder)?.body ?? -1);
    return (
      isSameSection(section, before) &&
      [
        { body, root: true },
        ...(bearer === -1 ? [] : [{ body: bearer, root: false }]),
      ].every(
        (one) =>
          !isMovedOtherwise(staging, changes, all, {
            ...one,
            interval: { start, end: start },
          }),
      )
    );
  }

  /** Let an entry begin at the place that is there. */
  function meet(
    entry: IAutoMovieResolvedPieces,
    section: IRootSection | null,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
    const same: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = {
      success: true,
      value: entry,
    };
    const { body } = entry;
    const second: number = entry.interval.start;
    const earlier: boolean = all.some(
      (one) => one.body === body && one.interval.end === second && one.interval.start < second,
    );
    if (section === null) return same;
    // At birth a stated root is the arrival for a partial grip. A complete
    // carrying relation places the body itself, and without a start a partial
    // grip places it too.
    let initial: IMoving | undefined;
    if (!earlier) {
      const source = staging.bodies[body]!;
      if (
        source.start === null ||
        seconds[source.from] !== second ||
        section.by !== "rest" ||
        entry.holder === -1
      )
        return same;
      if (bornAt !== second) {
        const starts = startsAt({ passes, staging }, seconds, second);
        if (!starts.success) return starts;
        births.clear();
        for (const one of starts.value) births.set(one.body, restMotion(one.root));
        bornAt = second;
      }
      initial = births.get(body);
      if (initial === undefined) return same;
    }
    const link: { readonly body: number; readonly link: number } | null =
      entry.holder === -1
        ? { body: -1, link: -1 }
        : holderLink(staging, body, entry.holder);
    if (link === null || entry.place === null || entry.attitude === null)
      return same;

    const before: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      all,
      initial === undefined
        ? [linkFrame(link.body, link.link), linkFrame(body, 0)]
        : [linkFrame(link.body, link.link)],
      second,
      initial === undefined ? "left" : "right",
    );
    if (!before.success) return before;
    const there: ReturnType<typeof relativeMotion> = relativeMotion(
      before.value[0]!,
      initial === undefined ? before.value[1]! : initial,
    );
    const place: IOffset = offsetOf(entry.place, there.place);
    const attitude: IOffset = offsetOf(entry.attitude, there.attitude);
    // Behind a release the body is let go no longer, and no hold has reached for it anew.
    const goesBack: boolean =
      !sections.includes(section) && isReleasedUntil(timed, body, second);
    if (
      [place, attitude].every(({ values, rates }) =>
        [...values, ...(goesBack ? rates : [])].every((value) => value === 0),
      )
    )
      return same;
    const isLedSection: boolean =
      section.by === "base" &&
      rawSections.some(
        (one) =>
          one.body === body &&
          one.by === "rest" &&
          one.interval.start <= second &&
          second < one.interval.end,
      );
    const missed: boolean =
      !goesBack && isMissed(timed, section, place.values, attitude.values);
    if (missed && typeof section.by !== "number" && !isLedSection) return same;
    const rest: boolean =
      !goesBack && (section.by === "rest" || (missed && !isLedSection));
    const until: number = rest
      ? entry.interval.end
      : nextMoment(timed, section);
    const added: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = passes.foldMotion(
      {
        pieces: [entry],
        corrections: [
          {
            body,
            interval: { start: second, end: until },
            holder: entry.holder,
            place: runOut("place", place, second, until, rest, goesBack),
            attitude: runOut(
              "attitude",
              attitude,
              second,
              until,
              rest,
              goesBack,
            ),
            coordinates: entry.coordinates.map(() => null),
            still: new Float64Array(entry.still.length),
          },
        ],
        demand: demand ?? null,
        tolerance: staging.staging.tolerance,
      },
    );
    return added.success ? { success: true, value: added.value[0]! } : added;
  }
}

/** What is there has more than a curve at its begin, in value and in change per second. */
interface IOffset {
  readonly values: Float64Array;
  readonly rates: Float64Array;
}

/** Compare what is there with a curve at its begin. */
function offsetOf(
  curve: IAutoMovieStagedCurve,
  { values, rates }: IOffset,
): IOffset {
  const [begin, goes]: readonly [Float64Array, Float64Array] = [
    new Float64Array(values.length),
    new Float64Array(values.length),
  ];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    curve.times[0]!,
    "right",
    begin,
    goes,
  );
  // Of the two forms of one attitude the nearer one is the difference that is meant.
  const sign: number =
    curve.kind === "attitude" &&
    values.reduce((sum, value, index) => sum + value * begin[index]!, 0) < 0
      ? -1
      : 1;
  return {
    values: values.map((value, index) => sign * value - begin[index]!),
    rates: rates.map((rate, index) => sign * rate - goes[index]!),
  };
}

function isMissed(
  { staging }: ITimed,
  { by }: IRootSection,
  place: Float64Array,
  attitude: Float64Array,
): boolean {
  // What rests stays where it is, however far that is from where it had been let go.
  if (by === "rest") return false;
  const statement = typeof by === "number"
    ? staging.statements[by]!.statement
    : null;
  const own = statement?.type === "relation" ? statement.tolerance : undefined;
  const distance: number = own?.distance ?? staging.staging.tolerance.distance;
  const angle: number = own?.angle ?? staging.staging.tolerance.angle;
  // The four numbers of two attitudes are half of the angle between them apart.
  return (
    lengthOf(place) > distance ||
      AutoMovieGeometryMath.degrees(2 * lengthOf(attitude)) > angle
  );
}

/** The next second behind the begin of a section at which something reads the body. */
function nextMoment(
  { staging, reads, schedule }: ITimed,
  { body, interval }: IRootSection,
): number {
  let next: number = interval.end;
  for (const statement of reads.bodies[body]!.root) {
    const { from, to, moments } = staging.statements[statement]!;
    for (const moment of [from, to, ...moments]) {
      if (moment < 0) continue;
      const second: number = schedule.seconds[moment]!;
      if (interval.start < second && second < next) next = second;
    }
  }
  return next;
}

/**
 * Let a difference run out, or let it stay.
 *
 * @param goes Whether it begins with the speed that is there. Else it begins from rest.
 */
function runOut(
  kind: "place" | "attitude",
  { values, rates }: IOffset,
  start: number,
  end: number,
  stays: boolean,
  goes: boolean,
): IAutoMovieStagedCurve {
  const fade: IAutoMovieStagedCurve | null = stays
    ? null
    : fadeCurve(
        kind,
        { values, rates: goes ? rates : new Float64Array(rates.length) },
        start,
        end,
      );
  // What runs out to nothing from nothing stands as well.
  return fade ?? standCurve(kind, values, { start, end });
}
