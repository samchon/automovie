import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagingMeetingSolid,
  IAutoMovieStagingMeetingStick,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsClearanceMeasuring } from "@automovie/kinematics";

import type { IFoundTouch } from "./IFoundTouch";
import type { IMoving } from "./IMoving";
import type { IStrike } from "./IStrike";
import type { ITimed } from "./ITimed";
import { WORLD } from "./WORLD";
import { addressKey } from "./addressKey";
import { arrivesAt } from "./arrivesAt";
import { findFirstTouch } from "./findFirstTouch";
import { frameMotion } from "./frameMotion";
import { isRunAt } from "./isRunAt";
import { meetingsOf } from "./meetingsOf";
import { momentKeys } from "./momentKeys";
import { partTouches } from "./partTouches";
import { prepareGapReader } from "./prepareGapReader";
import { relativeTo } from "./relativeTo";
import { rigidFrame } from "./rigidFrame";
import { statementInterval } from "./statementInterval";
import { strikesOf } from "./strikesOf";

/**
 * Find the touches of bodies that a played movement shows and that nothing foresaw.
 *
 * Two bodies that a law lets touch meet where their ways cross, or where a goal brings one to the
 * other. What they do from then on changes everything behind it, so the movement is played again with
 * the touch. For the same reason each body gets one new touch in a round, the earliest. A touch that a
 * later movement does not reach any more goes again.
 *
 * Solid bodies touch only with a speed. Without one they lie on each other, and who bears whom is a
 * matter of relations. Two that stick need no speed, also when they touch from the begin on.
 *
 * A pair that a relation joins is not looked at, and neither is one of which a run of loose things
 * moves a side. That run has met it.
 *
 * @param timed The staging that was played.
 * @param props.pieces Its movement.
 * @param props.measured The distances that were measured in it.
 * @param props.touches The touches with which it was played.
 * @param props.begin The second at which its leg begins. What lies before that is finished.
 * @param props.ends Tells for each body the second up to which its movement is played.
 * @param props.write Writes the movement, or gives `null` when that fails.
 */
export function findTouches(timed: ITimed, props: {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
  readonly touches: readonly IFoundTouch[];
  readonly begin: number;
  readonly ends: () => Float64Array;
  readonly write: () => IAutoMovieStagedMotion | null;
}): IFound {
  const { staging, schedule: { seconds } } = timed;
  const { pieces, measured, touches, begin } = props;
  const { tolerance } = staging.staging;
  if (!staging.statements.some(({ statement }) => lawOf(statement) !== null))
    return { touches: null, changed: [] };
  const keys: readonly string[] = momentKeys(staging);
  const numbers: ReadonlyMap<string, number> = new Map(
    staging.statements.map(({ address }, number) => [
      addressKey(address),
      number,
    ]),
  );

  const kept: readonly IFoundTouch[] = touches.filter(isStill);
  const known: readonly IFoundTouch[] = partTouches(
    timed,
    kept,
    begin,
    props.write,
  );
  const changed: IMet[] = [...touches.filter((touch) => !kept.includes(touch)), ...known.filter((
    touch,
    index,
  ) => touch !== kept[index])].map(
    (touch) => ({ touch, speed: 0 }),
  );
  // Behind a pair that parts just now nothing is known yet, so whatever else is met waits for that movement.
  const until: number = Math.min(
    ...changed.map(({ touch }) => touch.until ?? touch.second),
  );
  const read: ReturnType<typeof prepareGapReader> = prepareGapReader(
    timed,
    pieces,
  );
  const met: IMet[] = [...listArrivals(), ...listCrossings()]
    .filter(({ touch }) => touch.second < until)
    .sort((one, other) => one.touch.second - other.touch.second || compareText(one.touch.meeting, other.touch.meeting));
  const busy: Set<number> = new Set();
  let ends: Float64Array | null = null;
  const fresh: IFoundTouch[] = [];
  for (const one of met) {
    const { second, a, b } = one.touch;
    const bodies: readonly number[] = [a.body, b.body];
    ends ??= props.ends();
    if (!bodies.some((body) => busy.has(body) || second > ends![body]!)) {
      fresh.push(one.touch);
      changed.push(one);
    }
    // What a body does behind its first touch is not known, whether or not that one counts already.
    bodies.forEach((body) => busy.add(body));
  }
  if (changed.length === 0) return { touches: null, changed };
  return {
    touches: [...known, ...fresh].sort(
      (one, other) => one.second - other.second || compareText(one.meeting, other.meeting),
    ),
    changed,
  };

  /** Whether a movement still comes to a touch. One before the leg has happened. */
  function isStill({ meeting, moment, second, a, b }: IFoundTouch): boolean {
    if (second <= begin) return true;
    const number: number | undefined = numbers.get(meeting);
    if (
      number === undefined ||
      lawOf(staging.statements[number]!.statement) === null
    )
      return false;
    const at: number | undefined = moment === null
      ? second
      : seconds[keys.indexOf(moment)];
    if (at === undefined) return false;
    const both: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [a, b],
      at,
      sideAt([a, b], at),
    );
    return both.success &&
      AutoMovieGeometryVector3.distance(both.value[0]!.at.position, both.value[1]!.at.position) <= tolerance.distance;
  }

  /** The goals that bring two together which stick then. */
  function listArrivals(): readonly IMet[] {
    return staging.statements.flatMap((
      { statement, from },
      number,
    ): readonly IMet[] => {
      if (statement.type !== "goal") return [];
      const moment: string | undefined = keys[from];
      return strikesOf(timed, number).flatMap((strike): readonly IMet[] => {
        const { a, b, second, holds, isTurned } = strike;
        if (
          moment === undefined || holds.length === 0 || second <= begin || b.body === -1 || isJoined(a, b, second)
        )
          return [];
        if (
          known.some((touch) => touch.moment === moment && isPair(touch, a, b)) || !arrivesAt(timed, pieces, strike)
        )
          return [];
        const side: AutoMovieCompilerSide = sideAt([a, b], second);
        const end: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [a], second, side);
        if (!end.success) return [];
        const { position, rotation }: IAutoMovieRigidTransform = end.value[0]!.at;
        const outward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
        const normal: IAutoMovieVector3 = isTurned || a.site !== -1 ? outward : (read(a, b, second, side)?.normal ?? outward);
        return listMet({ a, b, second, side, moment, position, normal, statement: null });
      });
    });
  }

  /** The pairs whose ways cross. */
  function listCrossings(): readonly IMet[] {
    return measured.flatMap((
      { clearance: { a, b, statement, answer, interval, worst } },
    ): readonly IMet[] => {
      if (
        answer !== "below" || statement === -1 || a.body === b.body || a.body === -1 || b.body === -1
      )
        return [];
      const law = lawOf(staging.statements[statement]!.statement);
      if (law === null) return [];
      const opens: number = Math.max(
        statementInterval(staging, seconds, statement).start, ...[a, b].map((
          { body },
        ) => seconds[staging.bodies[body]!.from]!),
      );
      const gapAt = (second: number): number | null => read(a, b, second, second <= opens ? "right" : "left")?.distance ?? null;
      const from: number | undefined = [interval.start, ...(worst === null ? [] : [worst])].find((
        second,
      ) => (gapAt(second) ?? 0) < 0);
      if (from === undefined || isJoined(a, b, from)) return [];
      const last: readonly number[] = known.filter((touch) => isPair(touch, a, b)).flatMap((
        { second, until: parts },
      ) => [second, ...(parts === null ? [] : [parts])]);
      const earlier: readonly number[] = last.filter((second) => second <= from);
      const low: number = Math.max(opens, begin, ...earlier);
      if (low > from) return [];
      const first: ReturnType<typeof findFirstTouch> = findFirstTouch({ gapAt, from, low, tolerance });
      // What touches since a touch that is known, or since a leg before, is explained by that.
      if (
        first === null || (first.isOpen && (low !== opens || earlier.includes(low)))
      )
        return [];
      const { second, isOpen } = first;
      if (
        (second <= begin && !isOpen) || isJoined(a, b, second) || [a, b].some((
        { body },
      ) => isRunAt(timed, body, second))
      )
        return [];
      const side: AutoMovieCompilerSide = isOpen ? "right" : "left";
      const near: ReturnType<typeof read> = read(a, b, second, side);
      if (near === null) return [];
      const position: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(near.pointA, near.pointB), 1 / 2);
      return listMet({ a, b, second, side, moment: null, position, normal: near.normal, statement }).filter(
        ({ speed }) => law.type === "stick" || speed > tolerance.distance,
      );
    });
  }

  /**
   * Write a touch on the sides of its law.
   *
   * @param normal Unit direction from `a` to `b`.
   * @param statement Number of the law, or `null` for the first one that counts for the pair.
   */
  function listMet({ a, b, second, side, moment, position, normal, statement }: {
    readonly a: IPart;
    readonly b: IPart;
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
    readonly moment: string | null;
    readonly position: IAutoMovieVector3;
    readonly normal: IAutoMovieVector3;
    readonly statement: number | null;
  }): readonly IMet[] {
    const law = meetingsOf(timed, second, a).find((one) =>
      (statement === null || one.statement === statement) && one.others.some((
        { body, link },
      ) => body === b.body && link === b.link));
    if (law === undefined) return [];
    const sides: readonly IPart[] = law.isSecond ? [b, a] : [a, b];
    const along: IAutoMovieVector3 = law.isSecond
      ? AutoMovieGeometryVector3.scale(normal, -1)
      : normal;
    const at: IAutoMovieRigidTransform = {
      position,
      rotation: AutoMovieGeometryRotationOperations.shortestArcBetween(
        { x: 0, y: 1, z: 0 },
        along,
      ),
    };
    const links: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      sides.map((part) => frameOn(part, WORLD.at)),
      second,
      side,
    );
    if (!links.success) return [];
    const [first, other] = links.value.map((link, index) =>
      frameOn(sides[index]!, relativeTo(link.at, at)),
    ) as [IAutoMovieResolvedFrameFixed, IAutoMovieResolvedFrameFixed];
    const moving: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [first, other],
      second,
      side,
    );
    if (!moving.success) return [];
    const [own, its] = moving.value.map(
      ({ velocity }) => velocity.linear,
    ) as [IAutoMovieVector3, IAutoMovieVector3];
    return [
      {
        touch: {
          meeting: addressKey(staging.statements[law.statement]!.address),
          moment,
          second,
          until: null,
          a: first,
          b: other,
        },
        speed: AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.subtract(own, its),
          along,
        ),
      },
    ];
  }

  /** The side from which a second is read. A body that begins there has only what follows. */
  function sideAt(
    parts: readonly IPart[],
    second: number,
  ): AutoMovieCompilerSide {
    return parts.some(
      ({ body }) => second <= seconds[staging.bodies[body]!.from]!,
    )
      ? "right"
      : "left";
  }

  /** Whether a relation between two links goes on behind a second. */
  function isJoined(a: IPart, b: IPart, second: number): boolean {
    return staging.statements.some(({ statement, frames }, number) => {
      if (statement.type !== "relation") return false;
      const { start, end } = statementInterval(staging, seconds, number);
      if (!(start <= second && second < end)) return false;
      const [one, other] = [rigidFrame(frames[0]!), rigidFrame(frames[1]!)];
      return one !== null && other !== null && isPair({ a: one, b: other }, a, b);
    });
  }
}

/** A link of a body. */
type IPart = Pick<IStrike.IStruck, "body" | "link">;

/** A touch with the speed at which both came together, metres per second. */
interface IMet {
  readonly touch: IFoundTouch;
  readonly speed: number;
}

/** What a movement shows of the touches of its bodies. */
interface IFound {
  /** Every touch, in order of time, or `null` when the movement was played with just these. */
  readonly touches: readonly IFoundTouch[] | null;

  /** What is new or no longer so. */
  readonly changed: readonly IMet[];
}

/** The law of a statement under which both sides can touch and something follows from it, or `null`. */
function lawOf(
  statement: IAutoMovieResolvedStatement["statement"],
): AutoMovieResolvedNumbers<IAutoMovieStagingMeetingSolid | IAutoMovieStagingMeetingStick> | null {
  if (statement.type !== "meeting") return null;
  const { law } = statement;
  return law.type === "solid" || law.type === "stick" ? law : null;
}

function isPair(
  pair: { readonly a: IPart; readonly b: IPart },
  a: IPart,
  b: IPart,
): boolean {
  const isSame = (one: IPart, other: IPart): boolean => one.body === other.body &&
    one.link === other.link;
  return (isSame(pair.a, a) &&
    isSame(pair.b, b)) ||
    (isSame(pair.a, b) &&
    isSame(pair.b, a));
}

function frameOn(
  { body, link }: IPart,
  transform: IAutoMovieRigidTransform,
): IAutoMovieResolvedFrameFixed {
  return { type: "fixed", body, link, site: -1, transform };
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
