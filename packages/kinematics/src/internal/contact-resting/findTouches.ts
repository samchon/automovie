import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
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
import type { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { readerCuts } from "../clearance-measuring/readerCuts";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateStatement } from "../finding-placing/locateStatement";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { sidesOf } from "../frame-moving/sidesOf";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { borneBodies } from "../frame-owners/borneBodies";
import type { ITimed } from "../leg-solving/ITimed";
import { isRunAt } from "../loose-running/isRunAt";
import { nearestCut } from "../phase-cut/nearestCut";
import { statementInterval } from "../schedule-setting/statementInterval";
import { addressKey } from "../staging-reading/addressKey";
import type { IStrike } from "../strike-resolving/IStrike";
import { strikesOf } from "../strike-resolving/strikesOf";
import { arrivesAt } from "../target-solving/arrivesAt";
import type { IFirstTouch } from "./IFirstTouch";
import type { IFoundTouch } from "./IFoundTouch";
import type { IOpenCrossing } from "./IOpenCrossing";
import { countTouches } from "./countTouches";
import { findFirstTouch } from "./findFirstTouch";
import { isTouchPair } from "./isTouchPair";
import { partTouches } from "./partTouches";
import { prepareGapReader } from "./prepareGapReader";
import { prepareMeetingReader } from "./prepareMeetingReader";
import { prepareTouchMoments } from "./prepareTouchMoments";
import { prepareTouchPairs } from "./prepareTouchPairs";
import { relativeTurns } from "./relativeTurns";
import { stayOutside } from "./stayOutside";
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
 * A pair that a relation joins is not looked at, nor one that a goal keeps without a gap, because it
 * touches already. What strikes before that is still found. Where the ways cross within the tolerance of
 * a strike that a goal declares, that strike is the touch. A nearby moment can take a touch if
 * both still meet there. A run of loose things finds the touches on its own way.
 *
 * @param timed The staging that was played.
 * @param props.pieces Its movement.
 * @param props.measured The distances that were measured in it.
 * @param props.touches The touches with which it was played.
 * @param props.counts The rounds that were done, by `touchKey` for those of touches.
 * @param props.begin The second at which its leg begins. What lies before that is finished.
 * @param props.ends Tells for each body the second up to which its movement is played.
 * @param props.write Writes the movement, or gives `null` when that fails.
 * @param props.exhausted Report what remains without preparing another round.
 */
export function findTouches(timed: ITimed, props: {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
  readonly touches: readonly IFoundTouch[];
  readonly counts: ReadonlyMap<string, number>;
  readonly begin: number;
  readonly ends: () => Float64Array;
  readonly write: () => IAutoMovieStagedMotion | null;
  /** Loose link identities collected by the draft writer, when available. */
  readonly impactLinks?: ReadonlyMap<Int32Array, readonly [number | null, number | null]>;
  readonly exhausted?: boolean;
}): IFound {
  const { staging, schedule: { seconds } } = timed;
  const { pieces, measured, touches, counts, begin } = props;
  const { tolerance } = staging.staging;
  const laws: ReadonlySet<string> = new Set(
    staging.statements.flatMap(({ statement }) => lawOf(statement)?.type ?? []),
  );
  if (laws.size === 0) return { next: null, open: [], fresh: [] };
  // A round changes no statement, so each of these is written once, by the first that asks for it.
  const meetings = prepareMeetingReader(timed);
  let names: ReturnType<typeof prepareTouchMoments> | undefined;
  let numbers: ReadonlyMap<string, number> | undefined;
  let joins: ReadonlyMap<number, readonly IJoin[]> | undefined;
  let activeCounts: Map<string, number> | undefined;
  const missed: IOpenTouch[] = touches.flatMap(listMissed);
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
  const pairTouches = prepareTouchPairs(known);
  let arrivals: readonly IStrike[] | undefined;
  let strikesByPair: ReturnType<typeof prepareTouchPairs<IStrike>> | undefined;
  const parted: readonly IFoundTouch[] = known.filter(
    (touch, index) => touch !== touches[index],
  );
  // Behind a pair that parts just now nothing is known yet, so whatever else is met waits for that movement.
  let until: number = Infinity;
  for (const touch of parted) {
    const at = touch.until!;
    until = Math.min(until, at);
    if (props.exhausted) {
      // The motion still holds this pair to the end of its meeting law.
      const meeting = staging.statements[meetingOf(touch.meeting)!]!;
      missed.push({ touch, at, remains: { value: seconds[meeting.to]! - at, unit: "s" } });
    }
  }
  let gapReader: ReturnType<typeof prepareGapReader> | undefined;
  const read: ReturnType<typeof prepareGapReader> = (a, b, second, side, statement) =>
    (gapReader ??= prepareGapReader(timed, pieces))(a, b, second, side, statement);
  let piecesByBody: Map<number, IAutoMovieResolvedPieces[]> | undefined;
  let overlapsByPair: Map<string, number[]> | undefined;
  const turns: Map<number, readonly number[]> = new Map();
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
    // Stationary contact has no direction, even when reversing the normal negates zero.
    remains: { value: speed === 0 ? 0 : speed, unit: "m/s" },
  });
  return {
    next: props.exhausted || (fresh.length === 0 && parted.length === 0) ? null : layFresh(),
    open: [...missed, ...moved.map(openOf)],
    fresh: fresh.map(openOf),
  };

  /**
   * Every second at which a curve that moves one of two bodies changes or turns, in rising order. What
   * another body does changes nothing between these two.
   */
  function cutsOf({ body: a }: IPart, { body: b }: IPart): readonly number[] {
    const key: number = pairOf(a, b);
    let own: readonly number[] | undefined = turns.get(key);
    if (own === undefined) {
      if (piecesByBody === undefined) {
        piecesByBody = new Map();
        for (let i: number = 0; i < pieces.length; ++i) {
          const piece: IAutoMovieResolvedPieces = pieces[i]!;
          let list = piecesByBody.get(piece.body);
          if (list === undefined) piecesByBody.set(piece.body, (list = []));
          list.push(piece);
        }
      }
      const bodies: ReadonlySet<number> = borneBodies(staging, pieces, [a, b]);
      const relevant: IAutoMovieResolvedPieces[] = [];
      for (const body of bodies) {
        const list = piecesByBody.get(body);
        if (list !== undefined) relevant.push(...list);
      }
      own = [...readerCuts(relevant, [])]
        .sort((one: number, other: number): number => one - other);
      turns.set(key, own);
    }
    return own;
  }

  /** Canonical order-independent key for a pair of `(body, link)` parts. */
  function linkPairKey(a: IPart, b: IPart): string {
    return a.body < b.body || (a.body === b.body && a.link <= b.link)
      ? `${a.body}:${a.link}/${b.body}:${b.link}`
      : `${b.body}:${b.link}/${a.body}:${a.link}`;
  }

  /** The seconds at which the links of a touch were measured to overlap most. */
  function overlapsOf(touch: IFoundTouch): readonly number[] {
    if (overlapsByPair === undefined) {
      overlapsByPair = new Map();
      for (let i: number = 0; i < measured.length; ++i) {
        const { a, b, answer, worst } = measured[i]!.clearance;
        if (answer !== "below" || worst === null) continue;
        const key: string = linkPairKey(a, b);
        let list = overlapsByPair.get(key);
        if (list === undefined) overlapsByPair.set(key, (list = []));
        list.push(worst);
      }
    }
    return overlapsByPair.get(linkPairKey(touch.a, touch.b)) ?? [];
  }

  /**
   * Lay the new touches. From the first change of a body on, its movement is another one. So whatever
   * it touches behind that is found anew, and that changes the other body as well.
   */
  function layFresh(): NonNullable<IFound["next"]> {
    const changes: Map<number, number> = new Map();
    const change = ({ a, b }: IFoundTouch, second: number): void =>
      [a.body, b.body].forEach((body) =>
        changes.set(body, Math.min(second, changes.get(body) ?? Infinity)),
      );
    const added: ReadonlySet<IFoundTouch> = new Set(
      fresh.map(({ touch }) =>
        stayOutside(
          timed,
          pieces,
          touch,
          meetingOf(touch.meeting) ?? -1,
          cutsOf(touch.a, touch.b),
          overlapsOf(touch),
        ),
      ),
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
    const total: number = counts.get(key) ?? 0;
    if (total === 0) return false;
    if (activeCounts === undefined) {
      activeCounts = new Map();
      const missedSet: ReadonlySet<IFoundTouch> = new Set(
        missed.map((other) => other.touch),
      );
      for (const one of touches) {
        if (one.second <= begin || missedSet.has(one)) continue;
        const oneKey: string = touchKey(one);
        activeCounts.set(oneKey, (activeCounts.get(oneKey) ?? 0) + 1);
      }
    }
    return total > (activeCounts.get(key) ?? 0);
  }

  /** Tell a touch to which the movement does not come any more. One before the leg has happened. */
  function listMissed(touch: IFoundTouch): readonly IOpenTouch[] {
    const { moment, second, a, b } = touch;
    if (second <= begin) return [];
    const at: number = moment === null
      ? second
      : (seconds[momentNames().indexOf(moment)] ?? second);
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

  /** A goal strikes at its first moment. Keep the same order for arrivals and crossings. */
  function goalStrikes(): readonly IStrike[] {
    arrivals ??= staging.statements.flatMap(({ statement }, number) =>
      statement.type === "goal" && statement.aim.type === "frame" ? strikesOf(timed, number, undefined, meetings) : [],
    );
    return arrivals;
  }

  /** The goals that bring two together which stick then. */
  function listArrivals(): readonly IMet[] {
    if (!laws.has("stick")) return [];
    return goalStrikes().flatMap((strike): readonly IMet[] => {
      const { from } = staging.statements[strike.statement]!;
      if (seconds[from]! <= begin) return [];
      const moment = staging.moments[from] && momentNames().keyOf(from);
      const { a, b, second, holds, isTurned } = strike;
      if (
        moment === undefined || holds.length === 0 || second <= begin || b.body === -1 || isJoined(a, b, second)
      )
        return [];
      if (
        pairTouches(a, b).some((touch) => touch.moment === moment)
      )
        return [];
      const arrival: ReturnType<typeof arrivesAt> = arrivesAt(timed, pieces, strike, read);
      if (!arrival?.end) return [];
      const side: AutoMovieCompilerSide = sideAt([a, b], second);
      const { witness, meeting }: IStrike = arrival.strike;
      const position: IAutoMovieVector3 = witness?.point ?? arrival.end.position;
      const normal: IAutoMovieVector3 = witness?.normal ??
        (isTurned || a.site !== -1 ? undefined : read(a, b, second, side, meeting)?.normal) ??
        AutoMovieGeometryQuaternion.rotateVector(arrival.end.rotation, { x: 0, y: 1, z: 0 });
      return listMet({ a, b, second, side, moment, position, normal, statement: meeting ?? null });
    });
  }

  /** The pairs whose ways cross. */
  function listCrossings(): readonly IMet[] {
    return measured.flatMap((
      { clearance: { a, b, statement, answer, interval, least, worst } }: AutoMovieKinematicsClearanceMeasuring.IMeasured,
    ): readonly IMet[] => {
      if (
        statement === -1 || a.body === b.body || a.body === -1 || b.body === -1
      )
        return [];
      const law: ReturnType<typeof lawOf> = lawOf(staging.statements[statement]!.statement);
      if (law === null) return [];
      const opens: number = Math.max(
        statementInterval(staging, seconds, statement).start, ...[a, b].map((
          { body },
        ) => seconds[staging.bodies[body]!.from]!),
      );
      const resting: boolean = law.type === "stick" && answer === "clear" && least !== null && least <= 0 &&
        interval.start === opens;
      if (!resting && answer !== "below") return [];
      function sample(
        at: number,
      ): AutoMoviePhysicsClearanceReading.IReading | null {
        return read(a, b, at, at <= opens ? "right" : "left", statement);
      }
      const entry: AutoMoviePhysicsClearanceReading.IReading | null = sample(interval.start);
      if (entry === null || (resting && entry.distance > 0)) return [];
      const from: number | null = resting || entry.distance < 0 ? interval.start : worst;
      // A goal can close the gap after the crossing but before the measured overlap.
      if (from === null) return [];
      // A touch that lasts already keeps one point of both outside. Only another one can come in there.
      const pair = pairTouches(a, b);
      const lasting: readonly IFoundTouch[] = pair.filter((touch) => touch.outside !== undefined &&
        touch.second <= from && (touch.until === null || from <= touch.until));
      if (lasting.length > 0)
        return listCorner(a, b, statement, lasting, worst ?? from);
      const closed: AutoMoviePhysicsClearanceReading.IReading | null = from === interval.start ? entry : sample(from);
      if (closed === null || (!resting && closed.distance >= 0)) return [];
      let low: number = Math.max(opens, begin);
      let explained: boolean = low !== opens;
      let prior: IFoundTouch | undefined;
      for (const touch of pair) {
        for (const time of [touch.second, touch.until])
          if (time !== null && time >= low && time <= from) {
            low = time;
            explained = true;
            prior = time === touch.second && touch.through !== undefined &&
              meetingOf(touch.meeting) === statement &&
              !missed.some((one: IOpenTouch): boolean => one.touch === touch) ? touch : undefined;
          }
      }
      if (low > from) return [];
      // A measured positive opening is already evidence of separation. Keep the
      // witnesses at the two bracket ends and any exact zero, not a history of poses.
      if (entry.distance > 0) low = Math.max(low, interval.start);
      let open: AutoMoviePhysicsClearanceReading.IReading = entry;
      let zero: AutoMoviePhysicsClearanceReading.IReading = entry;
      let zeroAt: number = interval.start;
      let initial: AutoMoviePhysicsClearanceReading.IReading = closed;
      let openAt: number = interval.start;
      function gapAt(at: number): number | null {
        const one: AutoMoviePhysicsClearanceReading.IReading | null = at === interval.start ? entry : at === from ? closed : sample(at);
        if (one === null) return null;
        if (at === low) initial = one;
        if (one.distance === 0) {
          zero = one;
          zeroAt = at;
        }
        if (one.distance > 0) {
          open = one;
          openAt = at;
        }
        return one.distance;
      }
      const first: IFirstTouch | IOpenCrossing | null = low === from ? { second: low, isOpen: true }
        : findFirstTouch({
          gapAt, from, low, tolerance, gap: closed.distance,
          cuts: cutsOf(a, b),
        });
      if (first !== null && "gap" in first) {
        tellCrossing(a, b, statement, first);
        return [];
      }
      if (first === null || (first.isOpen && explained)) return [];
      const { second, isOpen, through }: IFirstTouch = first;
      // A response can delay closing beyond the old bracket. Check for
      // separation on the new path, stopping at the first witness of reopening.
      if (prior?.through !== undefined) {
        if (second === prior.second) return [];
        let later: number = open.distance;
        let parted: boolean = false;
        const cuts: readonly number[] = cutsOf(a, b);
        let left: number = 0;
        let right: number = cuts.length;
        while (left < right) {
          const middle: number = Math.floor((left + right) / 2);
          if (cuts[middle]! < openAt) left = middle + 1;
          else right = middle;
        }
        let end = openAt;
        while (end > prior.second) {
          const cut = left > 0 ? Math.max(prior.second, cuts[--left]!) : prior.second;
          const probes = relativeTurns(pieces, a.body, b.body, cut, end, open.normal);
          for (const at of [...probes, cut]) {
            if (at === prior.second) break;
            const before = (at === interval.start ? entry : sample(at))?.distance;
            if (before === undefined) return [];
            if (before < later) {
              parted = true;
              break;
            }
            later = before;
          }
          if (parted) break;
          end = cut;
        }
        if (!parted) {
          const at: AutoMoviePhysicsClearanceReading.IReading | null = read(a, b, prior.second, "right", statement);
          if (
            at !== null && at.distance <= tolerance.distance && later <= at.distance
          )
            return [];
        }
      }
      if (
        (second <= begin && !isOpen) || isJoined(a, b, second, statement) ||
        isRunAt(timed, a.body, second) || isRunAt(timed, b.body, second)
      )
        return [];
      // A crossing after a goal can still need a plane that keeps the links apart.
      // Moving it to that goal first would make the goal swallow the crossing.
      if (isStruckNext(a, b, second, sample)) return [];
      const at = (
        when: number,
        near: AutoMoviePhysicsClearanceReading.IReading,
      ): readonly IMet[] =>
        listMet({
          a, b, second: when, side: isOpen || when <= opens ? "right" : "left", moment: null,
          position: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(near.pointA, near.pointB), 1 / 2),
          normal: near.normal, statement,
          through: when < second ? (through ?? second) : through !== undefined && when < through ? through : undefined,
        });
      // The crossing decides whether the links come together. A nearby cut can
      // carry their contact frames even when the links were still at that cut.
      const [hit] = at(second, isOpen ? initial : zero.distance === 0 && second === zeroAt ? zero : open);
      if (!hit) return [];
      const comesTogether = law.type === "stick" || hit.speed > 0;
      if (!comesTogether) return [];
      if (isOpen) return [hit];
      const when: number = beside(a, b, second, true);
      if (when !== second && when >= opens && when <= from) {
        const near = sample(when);
        if (near !== null && Math.abs(near.distance) <= tolerance.distance) {
          const [aligned] = at(when, near);
          if (aligned) return [{ touch: aligned.touch, speed: hit.speed }];
        }
      }
      return [hit];
    });
  }

  /**
   * A candidate moment within the same cut as a touch, or the touch itself.
   *
   * The phases join such moments, so a touch beside one would begin with it and strike behind it. The moment
   * before it counts first. The caller checks the gap there. Where the same two have touched or
   * parted there already, a further touch keeps its own second.
   *
   * @param isLate Whether a moment behind the touch can take it.
   */
  function beside(
    a: IPart,
    b: IPart,
    second: number,
    isLate: boolean,
  ): number {
    const nearest: number = nearestCut(tolerance.time);
    const isBeside = (at: number | null): boolean => at !== null &&
      Math.abs(at - second) < nearest;
    if (
      pairTouches(a, b).some((touch) => isBeside(touch.second) || isBeside(touch.until))
    )
      return second;
    let before: number | undefined;
    let after: number | undefined;
    for (const at of seconds) {
      if (at <= begin || !isBeside(at)) continue;
      if (at <= second) before = Math.max(before ?? at, at);
      else if (isLate) after = Math.min(after ?? at, at);
    }
    const at: number = before ?? after ?? second;
    return at !== second && (isJoined(a, b, at) || [a, b].some(({ body }) =>
      at < seconds[staging.bodies[body]!.from]! || at > seconds[staging.bodies[body]!.to]!)) ? second : at;
  }

  /**
   * Whether two that cross are on their way to a strike that a goal declares. Until then they come no
   * further into each other than the tolerance and do not part, so both are one touch, that of the goal.
   */
  function isStruckNext(
    a: IPart,
    b: IPart,
    second: number,
    sample: (at: number) => AutoMoviePhysicsClearanceReading.IReading | null,
  ): boolean {
    strikesByPair ??= prepareTouchPairs(goalStrikes());
    return strikesByPair(a, b).some((strike): boolean =>
        strike.second >= second &&
        [...cutsOf(a, b).filter((cut) => second < cut && cut < strike.second), strike.second].every((
          at,
        ) => {
          const gap: number | undefined = sample(at)?.distance;
          return gap !== undefined && Math.abs(gap) <= tolerance.distance;
        }) &&
        arrivesAt(timed, pieces, strike, read) !== null);
  }

  /**
   * Find where another point of two solids that are kept apart at some points comes through their plane.
   *
   * The deepest point of the overlap is the next one that has to be kept out, until enough of them
   * bear the pair. One that is kept already leaves a miss and no other touch.
   *
   * @param lasting The touches that keep the pair apart then.
   * @param at A second at which both overlap.
   */
  function listCorner(
    a: IPart,
    b: IPart,
    statement: number,
    lasting: readonly IFoundTouch[],
    at: number,
  ): readonly IMet[] {
    const deepest: AutoMoviePhysicsClearanceReading.IReading | null = read(
      a,
      b,
      at,
      sideAt([a, b], at),
      statement,
    );
    if (deepest === null || lasting.length >= CORNERS) return [];
    const touch: IFoundTouch = lasting[0]!;
    const isOnA: boolean = touch.outside === "a";
    const [plane, held]: readonly IAutoMovieResolvedFrameFixed[] = isOnA
      ? [touch.a, touch.b]
      : [touch.b, touch.a];
    const isHeldA: boolean = held!.body === a.body && held!.link === a.link;
    /** Both frames in the world, or nothing where that is told. */
    const placesAt = (
      frames: readonly IAutoMovieResolvedFrameFixed[],
      second: number,
    ): readonly IMoving[] | null => {
      const both: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timed,
        pieces,
        frames,
        second,
        sideAt([a, b], second),
      );
      findingsOf(both).forEach((finding) => timed.passes.tell(finding, second));
      return both.success ? both.value : null;
    };
    const link: IMoving | undefined = placesAt(
      [frameOn(held!, WORLD.at)],
      at,
    )?.[0];
    if (link === undefined) return [];
    const corner: IAutoMovieResolvedFrameFixed = frameOn(
      held!,
      relativeTo(link.at, {
        ...WORLD.at,
        position: isHeldA ? deepest.pointA : deepest.pointB,
      }),
    );
    if (lasting.some((one: IFoundTouch): boolean => AutoMovieGeometryVector3.distance(
      (isOnA ? one.b : one.a).transform.position, corner.transform.position,
    ) <= tolerance.distance)) return [];
    const gapAt = (second: number): number | null => {
      const both: readonly IMoving[] | null = placesAt(
        [plane!, corner],
        second,
      );
      if (both === null) return null;
      const { y }: IAutoMovieVector3 = relativeTo(
        both[0]!.at,
        both[1]!.at,
      ).position;
      return isOnA ? y : -y;
    };
    const gap: number | null = gapAt(at);
    const penetrates = gap !== null && gap < -tolerance.distance;
    if (!penetrates) return [];
    const first: IFirstTouch | IOpenCrossing | null = findFirstTouch({
      gapAt,
      from: at,
      low: touch.second,
      gap,
      tolerance,
      cuts: cutsOf(a, b),
    });
    if (first === null) return [];
    if ("gap" in first) {
      tellCrossing(a, b, statement, first);
      return [];
    }
    // The corner can cross before a goal starts or while a goal that
    // has since ended still keeps the links together.
    if (first.second < begin || isJoined(a, b, first.second, statement)) return [];
    const near: number = beside(a, b, first.second, true);
    const second: number = near !== first.second && near >= begin && near > touch.second && near <= at &&
      Math.abs(gapAt(near) ?? Infinity) <= tolerance.distance ? near : first.second;
    const both: readonly IMoving[] | null = placesAt([plane!, corner], second);
    if (both === null) return [];
    // The plane leads from the first side of its touch to the other one.
    const isAlong: boolean = touch.a.body === a.body && touch.a.link === a.link;
    return listMet({
      a,
      b,
      second,
      side: sideAt([a, b], second),
      moment: null,
      position: both[1]!.at.position,
      normal: AutoMovieGeometryQuaternion.rotateVector(both[0]!.at.rotation, {
        x: 0,
        y: isAlong ? 1 : -1,
        z: 0,
      }),
      statement,
    });
  }

  /** Tell a pair that overlaps without a second at which it touched, so that its law cannot answer. */
  function tellCrossing(
    a: IPart,
    b: IPart,
    statement: number,
    { apart, overlaps, gap }: IOpenCrossing,
  ): void {
    const [one, other]: readonly string[] = [a, b].map(
      ({ body, link }: IPart): string => {
        const { id, rig }: IAutoMovieResolvedBody = staging.bodies[body]!;
        return `${rig.links[link]!.id} of ${id}`;
      },
    );
    timed.passes.tell(stagingFinding({
      kind: "undecided",
      severity: "warning",
      segments: locateStatement(staging.staging.statements, staging.statements[statement]!.address),
      value: [apart, overlaps],
      expected: "A second at which both touch",
      reason: `The ${one} and the ${other} are ${gap} m apart at ${apart} s and overlap at ${overlaps} s. No touch lies between both, so the law of their meeting is not played.`,
      fix: "Let the movement of both go on without a jump there.",
    }), overlaps);
  }

  /** Pairs whose loose run caught a stick meeting as an impact. */
  function listStuck(): readonly IMet[] {
    if (timed.requests.length === 0 || !laws.has("stick")) return [];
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
      const statement: number | undefined = meetingOf(
        addressKey(event.statement),
      );
      if (
        statement === undefined ||
        lawOf(staging.statements[statement]!.statement)?.type !== "stick"
      )
        continue;
      const bodyA: number = event.bodies[0]!;
      const bodyB: number = event.bodies[1]!;
      const side: AutoMovieCompilerSide = sideAt(
        [
          { body: bodyA, link: 0 },
          { body: bodyB, link: 0 },
        ],
        event.second,
      );
      const pair: readonly [IPart, IPart] | null = nearestStuckLinks(
        bodyA,
        bodyB,
        statement,
        event.second,
        side,
        props.impactLinks?.get(event.bodies),
      );
      if (pair === null) continue;
      const [a, b] = pair;
      if (
        isJoined(a, b, event.second) ||
        pairTouches(a, b).some(
          (touch) =>
            touch.second <= event.second &&
            (touch.until === null || event.second < touch.until),
        )
      )
        continue;
      // Behind its impact the run shows them parting again, so no later moment can take the touch.
      const when: number = beside(a, b, event.second, false);
      const near = when === event.second
        ? null
        : read(a, b, when, sideAt(pair, when), statement);
      const hit = near !== null && Math.abs(near.distance) <= tolerance.distance
        ? near
        : null;
      const second: number = hit === null ? event.second : when;
      found.push(
        ...listMet({
          a,
          b,
          second,
          side: sideAt([a, b], second),
          moment: null,
          position: hit === null ? event.point : AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(hit.pointA, hit.pointB), 1 / 2),
          normal: hit?.normal ?? event.normal,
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
    links?: readonly [number | null, number | null],
  ): readonly [IPart, IPart] | null {
    const linksA: number = staging.bodies[bodyA]!.rig.links.length;
    const linksB: number = staging.bodies[bodyB]!.rig.links.length;
    if (linksA === 1 && linksB === 1)
      return [{ body: bodyA, link: 0 }, { body: bodyB, link: 0 }];
    let best: readonly [IPart, IPart] | null = null;
    let bestGap: number = Infinity;
    const at = meetings(second, statement);
    for (let linkA: number = 0; linkA < linksA; ++linkA) {
      if (links && links[0] !== null && links[0] !== linkA) continue;
      const a: IPart = { body: bodyA, link: linkA };
      const [meeting] = at(a);
      if (meeting === undefined) continue;
      for (const b of meeting.others) {
        if (b.body !== bodyB || (links && links[1] !== null && links[1] !== b.link)) continue;
        const measured: AutoMoviePhysicsClearanceReading.IReading | null = read(
          a,
          b,
          second,
          side,
          statement,
        );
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
  function listMet({ a, b, second, side, moment, position, normal, statement, through }: {
    readonly a: IPart;
    readonly b: IPart;
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
    readonly moment: string | null;
    readonly position: IAutoMovieVector3;
    readonly normal: IAutoMovieVector3;
    readonly statement: number | null;
    readonly through?: number | undefined;
  }): readonly IMet[] {
    const law = meetings(second, statement)(a).find((one) =>
      one.others.some((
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
    findingsOf(links).forEach((finding) => timed.passes.tell(finding, second));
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
          ...(through === undefined ? {} : { through }),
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

  /** Whether something that keeps two links together goes on behind a second. */
  function isJoined(a: IPart, b: IPart, second: number, meeting?: number): boolean {
    joins ??= listJoins();
    // An upper bound can close the gap while allowing arbitrary penetration.
    // A solid directing one side to yield still has to enforce its lower bound.
    const law = meeting === undefined ? null : lawOf(staging.statements[meeting]!.statement);
    const directed = law?.type === "solid" && (law.moves === "a" || law.moves === "b");
    return joins.get(pairOf(a.body, b.body))?.some((join: IJoin): boolean =>
      !(directed && join.openBelow) && join.start <= second && second < join.end && isTouchPair(join, a, b)) ?? false;
  }

  /** What keeps two links together, relations and goals without a gap, by the pair of their bodies. */
  function listJoins(): ReadonlyMap<number, readonly IJoin[]> {
    const found: Map<number, IJoin[]> = new Map();
    for (const [number, resolved] of staging.statements.entries()) {
      if (
        resolved.statement.type !== "relation" &&
        !keepsClosed(resolved.statement)
      )
        continue;
      const [one, other] = sidesOf(staging, resolved).map((frames) =>
        frames.flatMap((frame) => rigidFrame(frame) ?? []),
      );
      if (one === undefined || other === undefined) continue;
      const { statement } = resolved;
      const openBelow = statement.type === "goal" && statement.aim.type === "measure" &&
        statement.aim.within.least === undefined;
      const interval: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      for (const a of one)
        for (const b of other) {
          const pair: number = pairOf(a.body, b.body);
          const join: IJoin = { ...interval, a, b, openBelow };
          const known: IJoin[] | undefined = found.get(pair);
          if (known === undefined) found.set(pair, [join]);
          else known.push(join);
        }
    }
    return found;
  }

  /** One number for two bodies in either order. The world counts as body -1. */
  function pairOf(a: number, b: number): number {
    return (Math.min(a, b) +
      1) * (staging.bodies.length +
      1) +
      Math.max(a, b) +
      1;
  }

  function momentNames(): ReturnType<typeof prepareTouchMoments> {
    names ??= prepareTouchMoments(staging);
    return names;
  }

  /** The number of the meeting that has an address. */
  function meetingOf(address: string): number | undefined {
    numbers ??= new Map(staging.statements.flatMap((
      { statement, address: own },
      number,
    ): (readonly [string, number])[] =>
      statement.type === "meeting" ? [[addressKey(own), number]] : []));
    return numbers.get(address);
  }
}

/**
 * Points at which two solids are kept apart at most. Four bear one flat side on another one.
 *
 * @reference [PhysX persistent contact manifold](https://github.com/NVIDIA-Omniverse/PhysX/blob/main/physx/source/geomutils/src/pcm/GuPersistentContactManifold.cpp): `addManifoldPoint`, one deepest point is added at a time, one near a kept point is the same, and at most `GU_MANIFOLD_CACHE_SIZE` stay.
 */
const CORNERS: number = 4;

/** A link of a body. */
type IPart = Pick<IStrike.IStruck, "body" | "link">;

/** Two links that a relation or a goal keeps together, with the time over which it does. */
interface IJoin
  extends IAutoMovieMotionInterval, Pick<IFoundTouch, "a" | "b"> {
  readonly openBelow: boolean;
}

/** A touch with the speed at which both came together, metres per second. */
interface IMet {
  readonly touch: IFoundTouch;
  readonly speed: number;
}

/** A touch that differs from the movement, with what is left between both. */
interface IOpenTouch extends Pick<IAutoMovieStagingReportRound, "remains"> {
  readonly touch: IFoundTouch;
  /** The missed release, when it differs from the start of the contact. */
  readonly at?: number;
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

/** Whether a goal wants two groups of solids without a gap between them. */
function keepsClosed(
  statement: IAutoMovieResolvedStatement["statement"],
): boolean {
  if (
    statement.type !== "goal" ||
    statement.aim.type !== "measure" ||
    statement.aim.measure.type !== "clearance"
  )
    return false;
  const { most } = statement.aim.within;
  return typeof most === "number" && most <= 0;
}

/** The law of a statement under which both sides can touch and something follows from it, or `null`. */
function lawOf(
  statement: IAutoMovieResolvedStatement["statement"],
): AutoMovieResolvedNumbers<IAutoMovieStagingMeetingSolid | IAutoMovieStagingMeetingStick> | null {
  if (statement.type !== "meeting") return null;
  const { law } = statement;
  return law.type === "solid" || law.type === "stick" ? law : null;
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
