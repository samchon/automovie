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
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import type { ITimed } from "../leg-solving/ITimed";
import { isRunAt } from "../loose-running/isRunAt";
import { statementInterval } from "../schedule-setting/statementInterval";
import { addressKey } from "../staging-reading/addressKey";
import { momentKeys } from "../staging-opening/momentKeys";
import type { IStrike } from "../strike-resolving/IStrike";
import { strikesOf } from "../strike-resolving/strikesOf";
import { arrivesAt } from "../target-solving/arrivesAt";
import type { IFoundTouch } from "./IFoundTouch";
import { countTouches } from "./countTouches";
import { findFirstTouch } from "./findFirstTouch";
import { meetingsOf } from "./meetingsOf";
import { partTouches } from "./partTouches";
import { prepareGapReader } from "./prepareGapReader";
import { touchKey } from "./touchKey";

/**
 * Find the touches of bodies that a played movement shows and that nothing foresaw.
 *
 * Two bodies that a law lets touch meet where their ways cross, or where a goal brings one to the
 * other. What they do from then on changes everything behind it, so the movement is played again with
 * the touch. For the same reason each body gets one new touch in a round, the earliest, and what its
 * bodies touch behind that is found anew.
 *
 * Each touch gets one round. When the movement of that round does not come to it any more, or comes to
 * it elsewhere, it stays where it was laid and is told. Whatever lies behind it is played with it, so
 * that is still found.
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
 * @param props.counts The rounds that were done, by `touchKey` for those of touches.
 * @param props.begin The second at which its leg begins. What lies before that is finished.
 * @param props.ends Tells for each body the second up to which its movement is played.
 * @param props.write Writes the movement, or gives `null` when that fails.
 */
export function findTouches(timed: ITimed, props: {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
  readonly touches: readonly IFoundTouch[];
  readonly counts: ReadonlyMap<string, number>;
  readonly begin: number;
  readonly ends: () => Float64Array;
  readonly write: () => IAutoMovieStagedMotion | null;
}): IFound {
  const { staging, schedule: { seconds } } = timed;
  const { pieces, measured, touches, counts, begin } = props;
  const { tolerance } = staging.staging;
  if (!staging.statements.some(({ statement }) => lawOf(statement) !== null))
    return { next: null, open: [], fresh: [] };
  const keys: readonly string[] = momentKeys(staging);
  const missed: readonly IOpenTouch[] = touches.flatMap(listMissed);
  let cachedMotion: IAutoMovieStagedMotion | null | undefined;
  const readMotion = (): IAutoMovieStagedMotion | null => {
    if (cachedMotion === undefined) cachedMotion = props.write();
    return cachedMotion;
  };
  const known: readonly IFoundTouch[] = partTouches(
    timed,
    touches,
    begin,
    readMotion,
  );
  const parted: readonly IFoundTouch[] = known.filter(
    (touch, index) => touch !== touches[index],
  );
  // Behind a pair that parts just now nothing is known yet, so whatever else is met waits for that movement.
  const until: number = Math.min(...parted.map((touch) => touch.until!));
  const read: ReturnType<typeof prepareGapReader> = prepareGapReader(
    timed,
    pieces,
  );
  const met: IMet[] = [...listArrivals(), ...listCrossings(), ...listStuck()]
    .filter(({ touch }) => touch.second < until)
    .sort((one, other) => one.touch.second - other.touch.second || compareText(one.touch.meeting, other.touch.meeting));
  const busy: Set<number> = new Set();
  let ends: Float64Array | null = null;
  const fresh: IMet[] = [];
  const moved: IMet[] = [];
  for (const one of met) {
    const { second, a, b } = one.touch;
    const bodies: readonly number[] = [a.body, b.body];
    ends ??= props.ends();
    const isPlayed: boolean = bodies.every((body) => second <= ends![body]!);
    if (isPlayed && isTried(one.touch)) {
      moved.push(one);
      continue;
    }
    if (isPlayed && !bodies.some((body) => busy.has(body))) fresh.push(one);
    // What a body does behind its first touch is not known, whether or not that one counts already.
    bodies.forEach((body) => busy.add(body));
  }
  const openOf = ({ touch, speed }: IMet): IOpenTouch => ({
    touch,
    remains: { value: speed, unit: "m/s" },
  });
  return {
    next: fresh.length === 0 && parted.length === 0 ? null : layFresh(),
    open: [...missed, ...moved.map(openOf)],
    fresh: fresh.map(openOf),
  };

  /**
   * Lay the new touches. From the first change of a body on, its movement is another one. So whatever
   * it touches behind that is found anew, and that changes the other body as well.
   */
  function layFresh(): NonNullable<IFound["next"]> {
    const changes: Map<number, number> = new Map();
    const change = ({ a, b }: IFoundTouch, second: number): void =>
      [a.body, b.body].forEach((body) =>
        changes.set(body, Math.min(second, changes.get(body) ?? Infinity)));
    const added: ReadonlySet<IFoundTouch> = new Set(
      fresh.map(({ touch }) => touch),
    );
    added.forEach((touch) => change(touch, touch.second));
    parted.forEach((touch) => change(touch, touch.until!));
    const laid: IFoundTouch[] = [];
    const gone: IFoundTouch[] = [];
    [...known, ...added].sort(
      (one, other) => one.second - other.second || compareText(one.meeting, other.meeting),
    ).forEach((touch) => {
      const { second, a, b } = touch;
      const isKept: boolean = [a.body, b.body].every(
        (body) => second <= (changes.get(body) ?? Infinity),
      );
      if (isKept) laid.push(touch);
      else {
        change(touch, second);
        if (!added.has(touch)) gone.push(touch);
      }
    });
    return {
      touches: laid,
      counts: countTouches(
        countTouches(counts, gone, -1),
        laid.filter((touch) => added.has(touch)),
        1,
      ),
    };
  }

  /**
   * Whether a touch had its round already. A pair may touch several times, so each round that it had
   * stands for one touch that is laid. When no movement comes to that one, the new one takes its place.
   */
  function isTried(touch: IFoundTouch): boolean {
    const key: string = touchKey(touch);
    return (counts.get(key) ?? 0) > touches.filter((one) =>
      one.second > begin && touchKey(one) === key &&
      !missed.some((other) => other.touch === one)).length;
  }

  /** Tell a touch to which the movement does not come any more. One before the leg has happened. */
  function listMissed(touch: IFoundTouch): readonly IOpenTouch[] {
    const { moment, second, a, b } = touch;
    if (second <= begin) return [];
    const at: number = moment === null
      ? second
      : (seconds[keys.indexOf(moment)] ?? second);
    const both: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [a, b],
      at,
      sideAt([a, b], at),
    );
    if (!both.success) {
      findingsOf(both).forEach((finding) => timed.passes.tell(finding, at));
      return [];
    }
    const apart: number = AutoMovieGeometryVector3.distance(
      both.value[0]!.at.position,
      both.value[1]!.at.position,
    );
    return apart <= tolerance.distance
      ? []
      : [{ touch, remains: { value: apart, unit: "m" } }];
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

  /** Pairs whose loose run caught a stick meeting as an impact. */
  function listStuck(): readonly IMet[] {
    if (timed.requests.length === 0) return [];
    const stickByKey: Map<string, number> = new Map();
    for (const [number, { statement, address }] of staging.statements.entries())
      if (statement.type === "meeting" && statement.law.type === "stick")
        stickByKey.set(addressKey(address), number);
    if (stickByKey.size === 0) return [];
    const motion: IAutoMovieStagedMotion | null = readMotion();
    if (motion === null) return [];
    const found: IMet[] = [];
    for (const event of motion.events) {
      if (
        event.kind !== "impact" ||
        event.second <= begin ||
        event.bodies.length !== 2 ||
        event.point === null ||
        event.normal === null
      )
        continue;
      const statement: number | undefined = stickByKey.get(
        addressKey(event.statement),
      );
      if (statement === undefined) continue;
      const bodyA: number = event.bodies[0]!;
      const bodyB: number = event.bodies[1]!;
      const side: AutoMovieCompilerSide = sideAt(
        [{ body: bodyA, link: 0 }, { body: bodyB, link: 0 }],
        event.second,
      );
      const pair: readonly [IPart, IPart] | null = nearestStuckLinks(
        bodyA,
        bodyB,
        statement,
        event.second,
        side,
      );
      if (pair === null) continue;
      const [a, b] = pair;
      if (
        isJoined(a, b, event.second) ||
        known.some(
          (touch) =>
            isPair(touch, a, b) &&
            touch.second <= event.second &&
            (touch.until === null || event.second < touch.until),
        )
      )
        continue;
      found.push(
        ...listMet({
          a,
          b,
          second: event.second,
          side,
          moment: null,
          position: event.point,
          normal: event.normal,
          statement,
        }),
      );
    }
    return found;
  }

  function nearestStuckLinks(
    bodyA: number,
    bodyB: number,
    statement: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly [IPart, IPart] | null {
    const linksA: number = staging.bodies[bodyA]!.rig.links.length;
    const linksB: number = staging.bodies[bodyB]!.rig.links.length;
    if (linksA === 1 && linksB === 1)
      return [{ body: bodyA, link: 0 }, { body: bodyB, link: 0 }];
    let best: readonly [IPart, IPart] | null = null;
    let bestGap: number = Infinity;
    for (let linkA: number = 0; linkA < linksA; ++linkA) {
      const a: IPart = { body: bodyA, link: linkA };
      const meeting = meetingsOf(timed, second, a).find(
        (one) => one.statement === statement,
      );
      if (meeting === undefined) continue;
      for (const b of meeting.others) {
        if (b.body !== bodyB) continue;
        const measured = read(a, b, second, side);
        if (measured === null) continue;
        const gap: number = Math.abs(measured.distance);
        if (gap < bestGap) {
          best = [a, b];
          bestGap = gap;
        }
      }
    }
    return best;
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
    // Both contact frames are fixed offsets on `links.value` whose world point is `position`,
    // so their linear velocities follow directly from the link velocities without a second pose read.
    const [own, its] = links.value.map((link) =>
      speedOfPoint(
        link.velocity,
        AutoMovieGeometryVector3.subtract(position, link.at.position),
      ),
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

/** A touch that differs from the movement, with what is left between both. */
interface IOpenTouch extends Pick<IAutoMovieStagingReportRound, "remains"> {
  readonly touch: IFoundTouch;
}

/** What a movement shows of the touches of its bodies. */
interface IFound {
  /** What the next round is played with, or `null` when no touch asks for one. */
  readonly next: {
    /** Every touch, in order of time. */
    readonly touches: readonly IFoundTouch[];

    /** The rounds with those of the new touches. */
    readonly counts: ReadonlyMap<string, number>;
  } | null;

  /** Those that had their round and are not where it laid them. */
  readonly open: readonly IOpenTouch[];

  /** The new ones. They are open too when no further round is played. */
  readonly fresh: readonly IOpenTouch[];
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
