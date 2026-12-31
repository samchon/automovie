import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILevelRegion } from "./ILevelRegion";
import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { clampMassPlace } from "./clampMassPlace";
import { cutLevelCurve } from "./cutLevelCurve";
import { listCurveKnots } from "./listCurveKnots";
import { listPressureCuts } from "./listPressureCuts";
import { listSwingKnots } from "./listSwingKnots";
import { outlineMassRegion } from "./outlineMassRegion";
import { prepareGroundLift } from "./prepareGroundLift";
import { readInnerRate } from "./readInnerRate";
import { readMassBase } from "./readMassBase";
import { shiftLoads } from "./shiftLoads";
import { solveMassLean } from "./solveMassLean";
import { sortSeconds } from "./sortSeconds";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Lead a mass beside the way that its bodies' own movement gives it, where its contacts do not bear that.
 *
 * On that way the mass asks for its load at `p = z - h z'' / (g + h'')`. Where this lies off the
 * supports, the nearest place `p + a` on them bears it. Then the mass has to go beside its way by a `d`
 * with `d'' = w² (d - a)` and `w² = (g + h'') / h`, which is a pendulum again. So the load is on the
 * supports at every second, and the mass begins to lean before they would lose it.
 *
 * It holds where all supports stay level or lift together, push upward and lie below the mass, and nothing pushes it
 * at once. A flight between such times belongs to them.
 *
 * @param burdens What other groups lay on this one, for a place of its centre.
 * @param pressure The contact force cuts used again when writing the mass.
 * @returns For each stretch its way, or `null` where the way of the bodies is borne or keys lead.
 */
export function leanBase(
  { stretches, start, end }: IMassCourse,
  base: NonNullable<IMassCourse["base"]>,
  world: IMassWorld,
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
  ) => readonly IMassBurden[],
  pressure: readonly ReturnType<typeof listPressureCuts>[] = stretches.map((stretch) => listPressureCuts(stretch, world.near)),
): readonly (IMassLean | null)[] {
  const { frame, fall, close, tolerance } = world;
  const found: (IMassLean | null)[] = stretches.map(() => null);
  if (fall <= 0) return found;
  const level = ({ x, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x, y: 0, z });
  const baseAt = (second: number, side: AutoMovieCompilerSide) => readMassBase(
    base,
    frame,
    second,
    side,
  );

  /** Mean height of the supports, or `null` where a stretch is not led here. */
  const lifts: NonNullable<ReturnType<typeof prepareGroundLift>>[] = [];
  const baseCuts: (readonly number[])[] = [];
  const limits: (readonly { end: number; speed: number }[])[] = [];
  const grounds: readonly (number | null)[] = stretches.map(readGround);
  let run: number = 0;
  for (let first: number = 0; first < stretches.length; ++first) {
    if (grounds[first] === null) continue;
    let after: number = first + 1;
    for (let next: number = after; next < stretches.length; ++next) {
      if (grounds[next] !== null) after = next + 1;
      else if (
        stretches[next]!.law !== "free" ||
        stretches[next]!.pushes.length > 0
      )
        break;
    }
    leadRun(first, after, run++);
    first = after - 1;
  }
  return found;

  function readGround(
    stretch: IMassStretch,
    index: number,
  ): number | null {
    const { law, begin, end: until, holders, pushes, source: { contacts } } = stretch;
    if (law !== "borne" || holders.length || pushes.length || !contacts.length)
      return null;
    let highest: number = -Infinity;
    let total: number = 0;
    let count: number = 0;
    for (const { at: { normal, corners, pull }, moves } of contacts) {
      if (moves && !lifts[index]) {
        const lift = prepareGroundLift(stretch, frame);
        if (!lift) return null;
        lifts[index] = lift;
      }
      if (!normal || frame.enter(normal).y <= 0 || pull === Infinity)
        return null;
      for (const corner of corners) {
        const height: number = frame.enter(corner).y;
        highest = Math.max(highest, height);
        total += height;
        ++count;
      }
    }
    // A low point can lie between all three probes of a base cubic.
    // Use its full vertical range, on the inward side of each cut.
    const lift = lifts[index];
    const knots: readonly number[] = sortSeconds([
      ...listCurveKnots(base, begin, until), ...(lift?.knots ?? []),
    ], 0);
    baseCuts[index] = knots;
    const bounds: { end: number; speed: number }[] = [];
    let since: number = begin;
    for (const end of [...knots, until]) {
      if (end <= since) continue;
      const part = { begin: since, end };
      const { y } = cutLevelCurve(base, part, frame);
      // The lowest base and the highest deck need not occur together.
      // A common translation cancels in clearance but still contributes
      // its acceleration to the force on the deck.
      const deck = lift && cutLevelCurve(lift.place, part, frame).y;
      const clearance = Float64Array.from(y, (value, i) => value - (deck?.[i] ?? 0));
      const span: number = end - since;
      const least: number = AutoMovieGeometryCubicPieceOperations.cubicRange(clearance, 0, 0, span).least;
      if (least <= highest) return null;
      // The acceleration is affine. Its maximum and the least clearance
      // need not coincide, but their ratio bounds the squared frequency.
      const pressed: number = fall + 2 * y[2]! + Math.max(0, 6 * y[3]! * span);
      bounds.push({
        end,
        speed: Math.sqrt(Math.max(0, pressed) / Math.max(close, least - highest)),
      });
      since = end;
    }
    limits[index] = bounds;
    return count ? total / count : null;
  }

  function leadRun(first: number, after: number, number: number): void {
    const pieces: readonly IPiece[] = Array.from({ length: after - first }, (
      _,
      index,
    ) => partStretch(first + index)).flat();
    if (
      pieces.every(({ ends }) => ends.every(({ aside }) => AutoMovieGeometryVector3.length(aside) <= tolerance))
    )
      return;
    const begun = baseAt(pieces[0]!.begin, "right");
    const ended = baseAt(stretches[after - 1]!.end, "left");
    const last: IPiece = pieces[pieces.length - 1]!;
    const isStart: boolean = first === 0;
    const from: IAutoMovieVector3 = isStart
      ? level(AutoMovieGeometryVector3.subtract(start.place, begun.place))
      : NONE;
    /** Where the load goes beside that of the base, at both ends of each piece. */
    let loads: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = pieces.map(
      ({ ends: [one, other] }) => [one.aside, other.aside],
    );
    let way: IWay = follow(pieces, loads, from);
    let used = loads;
    const shifts: readonly IAutoMovieVector3[] = isStart
      ? aimBegin(
          AutoMovieGeometryVector3.subtract(level(AutoMovieGeometryVector3.subtract(start.rate, begun.rate)), way[0]!(0).rate),
        )
      : [];
    const shiftOf = (node: number): IAutoMovieVector3 => shifts[node] ?? NONE;
    loads =
      loads.map(([one, other], piece) => [AutoMovieGeometryVector3.add(one, shiftOf(piece)), AutoMovieGeometryVector3.add(other, shiftOf(piece + 1))]);
    let unsettled: IPiece | undefined;
    for (let round: number = 0; ; ++round) {
      const asked: typeof loads = pieces.map(({ seconds, speed, ends }, piece) => {
        const at = (side: 0 | 1): IAutoMovieVector3 => {
          const own: number = ends[side].speed;
          const { place } = way[piece]!(side * seconds);
          // The piece has one speed, so its load lies where that gives the acceleration of the true one.
          return speed > 0 ? AutoMovieGeometryVector3.addScaled(place, AutoMovieGeometryVector3.subtract(loads[piece]![side], place), (own * own) / (speed * speed)) : NONE;
        };
        return [at(0), at(1)];
      });
      unsettled = pieces.find(({ speed, ends }, piece) => speed > 0 && ([0, 1] as const).some((side) => {
        // A load that counts by the greater true speed is off by less than its distance.
        const share: number = speed / Math.max(speed, ends[side].speed);
        return AutoMovieGeometryVector3.distance(asked[piece]![side], used[piece]![side]) * share * share > close;
      }));
      if (!unsettled || round === AGAIN) break;
      way = follow(pieces, asked, from);
      used = asked;
    }

    let cursor = 0;
    for (let index: number = first; index < after; ++index) {
      const firstPiece = cursor;
      const seconds: number[] = [];
      while (cursor < pieces.length && pieces[cursor]!.stretch === index) {
        if (cursor > firstPiece) seconds.push(pieces[cursor]!.begin);
        ++cursor;
      }
      found[index] = {
        run: number,
        seconds,
        ...(unsettled?.stretch === index && { unsettled: unsettled.begin }),
        read: (second, side) => {
          let low = 0;
          let high = seconds.length;
          while (low < high) {
            const mid = (low + high) >>> 1;
            if (side === "left" ? seconds[mid]! < second : seconds[mid]! <= second)
              low = mid + 1;
            else high = mid;
          }
          const piece = firstPiece + low;
          const { place, rate }: IMassPoint = way[piece]!(second - pieces[piece]!.begin);
          const beside: IMassPoint = baseAt(second, side);
          return { place: AutoMovieGeometryVector3.add(level(beside.place), place), rate: AutoMovieGeometryVector3.add(level(beside.rate), rate) };
        },
      };
    }

    function follow(
      own: readonly IPiece[],
      asides: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[],
      begin: IAutoMovieVector3,
    ): IWay {
      const closing: IAutoMovieVector3 = asides[asides.length - 1]![1];
      return solveMassLean(
        own.map(({ seconds, speed }, piece) => {
          const [one, other] = asides[piece]!;
          return {
            seconds,
            speed: speed || 1,
            load: speed > 0
              ? [one, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(other, one), 1 / seconds), NONE]
              : null,
            kept: 1,
            shift: NONE,
          };
        }),
        begin,
        own === pieces && end && after === stretches.length
          ? level(
              AutoMovieGeometryVector3.addScaled(
                AutoMovieGeometryVector3.subtract(end.place, ended.place),
                AutoMovieGeometryVector3.subtract(end.rate, ended.rate),
                1 / (last.speed || 1),
              ),
            )
          : closing,
        world.work,
      );
    }

    /** Move the first loads so that the mass begins with a speed. */
    function aimBegin(missing: IAutoMovieVector3): readonly IAutoMovieVector3[] {
      const pace: number = pieces[0]!.speed || 1;
      if (AutoMovieGeometryVector3.length(missing) <= tolerance * pace) return [];
      let [moving, felt, phase]: [number, number, number] = [0, 0, 0];
      for (const { seconds, speed } of pieces) {
        if (phase < AHEAD) ++moving;
        if (phase < FELT) ++felt;
        phase += seconds * speed;
      }
      const near: readonly IPiece[] = pieces.slice(0, felt);
      const gains: number[] = [];
      // The mass follows each axis alone and all of them alike, so one way shows what three nodes do.
      for (let node: number = 0; node < moving; node += AXES.length) {
        const unit = (one: number): IAutoMovieVector3 => (one < moving
          ? (AXES[one - node] ?? NONE)
          : NONE);
        const { x, y, z }: IAutoMovieVector3 = follow(near, near.map((_, piece) => [unit(piece), unit(piece + 1)]), NONE)[0]!(
          0,
        ).rate;
        gains.push(
          ...[x, y, z].slice(0, moving - node).map((rate) => rate / pace),
        );
      }
      const time: number = near[moving -
        1]!.begin + near[moving -
        1]!.seconds -
        near[0]!.begin;
      const nodes = Array.from({ length: moving }, (_, node) => {
        const [before, behind]: readonly (IPiece | undefined)[] = [
          pieces[node - 1],
          pieces[node],
        ];
        return {
          share: ((before?.seconds ?? 0) + behind!.seconds) / (2 * time),
          sides: [before?.ends[1], behind!.ends[0]].flatMap((one) =>
            (one?.region?.sides ?? []).map(({ x, z, most }) => ({
              x,
              z,
              most: most - x * (one!.place.x + one!.aside.x) - z * (one!.place.z + one!.aside.z),
            })),
          ),
        };
      });
      return shiftLoads(
        nodes,
        [{ x: 1, z: 0, miss: missing.x / pace }, { x: 0, z: 1, miss: missing.z / pace }].map((
          one,
        ) => ({ ...one, gains, spare: tolerance / 100, weight: BEGUN, rank: 0 })),
        close,
      )?.map(({ x, z }) => ({ x, y: 0, z })) ?? [];
    }
  }

  function partStretch(index: number): readonly IPiece[] {
    const { begin, end: until, source: { inner } } = stretches[index]!;
    const cuts = pressure[index];
    const borders: readonly number[] = [
      begin,
      ...sortSeconds(
        [
          ...(cuts?.active ?? []),
          ...(baseCuts[index] ?? listCurveKnots(base, begin, until)),
          ...(inner ? listCurveKnots(inner, begin, until) : []),
        ].filter((second) => second > begin && second < until),
        0,
      ),
      until,
    ];
    const bounds = limits[index];
    let cursor: number = 0;
    return borders.slice(0, -1).flatMap((since, border) => {
      const end: number = borders[border + 1]!;
      const over: number = end - since;
      const first = readEnd(index, since, "right");
      const last = readEnd(index, end, "left");
      while (bounds && cursor < bounds.length && bounds[cursor]!.end <= since) ++cursor;
      const count: number = Math.max(
        1,
        Math.ceil((over * Math.max(first.speed, bounds?.[cursor]?.speed ?? 0, last.speed)) / FINE),
      );
      world.work?.debit("operations", count);
      const interior: readonly number[] = count === 1 ? [] : listSwingKnots(since, end, over / count, world);
      const pieces: IPiece[] = [];
      let from: number = since;
      for (let part = 0; part <= interior.length; ++part) {
        const to: number = interior[part] ?? end;
        const at: number = from + (to - from) / 2;
        pieces.push({
          stretch: index,
          begin: from,
          seconds: to - from,
          speed: at === since ? first.speed : at === end ? last.speed : speedAt(index, at, at === from ? "right" : "left"),
          ends: [
            from === since ? first : readEnd(index, from, "right"),
            to === end ? last : readEnd(index, to, "left"),
          ],
        });
        from = to;
      }
      return pieces;
    });
  }

  /** How fast a mass runs away from its load, or 0 where nothing presses. */
  function speedAt(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    sample?: ReturnType<typeof baseAt>,
  ): number {
    const ground: number | null = grounds[index]!;
    if (ground === null) return 0;
    const { place, change } = sample ?? baseAt(second, side);
    return Math.sqrt(
      Math.max(0, fall + change.y) / Math.max(close, place.y - ground - (lifts[index]?.read(second, side) ?? 0)),
    );
  }

  function readEnd(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): IEnd {
    const sample = baseAt(second, side);
    const speed: number = speedAt(index, second, side, sample);
    const { place, change } = sample;
    const region: ILevelRegion | null = speed > 0
      ? outlineMassRegion(
          stretches[index]!,
          second,
          side,
          place,
          change,
          frame.enter(
            readInnerRate(stretches[index]!.source.inner, second, side),
          ),
          burdens(second, side, place),
          false,
          world,
        )
      : null;
    const { x, z } = clampMassPlace(
      place,
      region ? [{ whole: region, habit: null }] : [],
      "wished",
      close,
    );
    return {
      place,
      region,
      speed,
      aside: { x: x - place.x, y: 0, z: z - place.z },
    };
  }
}

/** Part of a pendulum's time over which one speed of it counts. */
const FINE: number = 0.25;

/** Times of a pendulum for which the load is moved to begin with the speed of the base. */
const AHEAD: number = 6;

/** Times of a pendulum behind which no load is felt at the begin by more than `exp(-12)` of itself. */
const FELT: number = 12;

/**
 * Most solves behind the first one, each with the speeds of the pendulum at both ends of a piece. Such a speed usually
 * differs by some hundredths from that of the piece, and each solve leaves about that part of the error. A run ends as
 * soon as each load lies where the way asks for it, and names its first piece where the last solve does not get there.
 */
const AGAIN: number = 8;

/** What a miss of the first speed costs, beside a load that moves as far. */
const BEGUN: number = 1e8;

/** A time in which the load goes straight beside that of the base. */
interface IPiece {
  readonly stretch: number;
  readonly begin: number;
  readonly seconds: number;

  /** `w` at its middle, per second, or 0 where nothing presses. */
  readonly speed: number;
  readonly ends: readonly [IEnd, IEnd];
}

/** The base at one end of a piece. */
interface IEnd {
  readonly place: IAutoMovieVector3;

  /** Where the contacts bear a mass that is accelerated as the base is, or `null` where nothing bounds that. */
  readonly region: ILevelRegion | null;

  /** `w` there, per second. */
  readonly speed: number;

  /** The way from the base into that region, metres. */
  readonly aside: IAutoMovieVector3;
}

/** Where the mass is beside its base, by piece and the seconds since its begin. */
type IWay = readonly ((seconds: number) => IMassPoint)[];
