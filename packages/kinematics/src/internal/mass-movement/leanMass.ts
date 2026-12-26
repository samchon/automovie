import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWant } from "./IMassWant";
import type { IMassWorld } from "./IMassWorld";
import { clampMassPlace } from "./clampMassPlace";
import { joinMass } from "./joinMass";
import { listCurveKnots } from "./listCurveKnots";
import { measureRegionReserve } from "./measureRegionReserve";
import { outlineMassRegion } from "./outlineMassRegion";
import { pullMassPlace } from "./pullMassPlace";
import { solveMassLean } from "./solveMassLean";
import { sortSeconds } from "./sortSeconds";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** Part of a pendulum's time between two knots. The load that is read from cubics errs by a two-hundredth. */
const FINE: number = 0.25;

/** Times of a pendulum in which a mass gets to where its next supports ask for it. */
const TAKEN: number = 3;

/**
 * Lead a mass over its supports so that the load stays where the supports are.
 *
 * At each change of contacts the load is inside both supports, by a share of them, and as near as
 * that allows to where the mass goes evenly between the places that are wanted. Between two changes
 * it goes straight. Where two supports that follow each other have no place in common the load
 * steps from one to the other. What the limbs turn against each other is added to it. The mass over that load
 * is the closed form of an upside-down pendulum. So a walk goes on over its feet, where a mass over
 * the middle of each foot would stop on it.
 *
 * It holds where all supports of a stretch stay at rest, push upward and lie below the mass. The
 * pendulum stands on their mean height. Where they lie apart in height by `d` under a mass at a
 * height `h` over that mean, a load at one of them asks for a lean that is another one by `d / 2h`
 * of itself. This is always less than the whole lean, which a way without one would miss.
 * A flight between two such stretches belongs to them. Anything else is led by keys.
 *
 * @param burdens What other groups lay on this one, for a place of its centre.
 * @returns For each stretch its way, or `null` where keys lead.
 */
export function leanMass(
  { stretches, start, end, wants, base, repeats }: IMassCourse,
  world: IMassWorld,
  burdens: (second: number, side: AutoMovieCompilerSide, centre: Vector) => readonly IMassBurden[],
): readonly (IMassLean | null)[] {
  const { frame, fall, close, near } = world;
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const last: Vector = repeats
    ? V.add(repeats.turn(start.place), repeats.shift)
    : (end ?? start).place;
  const heightAt = (second: number): number =>
    start.place.y + ((second - from) / (to - from)) * (last.y - start.place.y);
  const level = ({ x, z }: Vector): Vector => ({ x, y: 0, z });

  // Heights over the ground, or 0 where a stretch is not led here.
  const heights: readonly number[] = stretches.map((stretch) =>
    base ? 0 : readHeight(stretch),
  );
  const lines: readonly (readonly [second: number, place: Vector])[] = listLines();
  /** Supports under the way itself, by stretch, side and second. Each is asked for by its clamp and by its checks. */
  const outlined: Map<string, Region | null> = new Map();
  const found: (IMassLean | null)[] = stretches.map(() => null);
  if (!(fall > 0)) return found;
  let run: number = 0;
  for (let first: number = 0; first < stretches.length; ++first) {
    if (!heights[first]) continue;
    let after: number = first + 1;
    for (let next: number = after; next < stretches.length; ++next) {
      if (heights[next]) after = next + 1;
      else if (stretches[next]!.law !== "free") break;
    }
    leadRun(first, after, run++);
    first = after - 1;
  }
  return found;

  function readHeight(
    { law, begin, end: until, holders, source: { contacts } }: IMassStretch,
  ): number {
    if (law !== "borne" || holders.length || !contacts.length) return 0;
    const grounds: number[] = [];
    for (const { at: { normal, corners, pull }, moves } of contacts) {
      if (moves || !normal || frame.enter(normal).y <= 0 || pull === Infinity) return 0;
      grounds.push(...corners.map((corner) => frame.enter(corner).y));
    }
    const top: number = heightAt((begin + until) / 2);
    return Math.max(...grounds) < top
      ? top - grounds.reduce((sum, one) => sum + one, 0) / grounds.length
      : 0;
  }

  /** The places that are wanted, in order of time, from the begin on. */
  function listLines(): readonly (readonly [number, Vector])[] {
    const found: (readonly [number, Vector])[] = [[from, level(start.place)]];
    for (const second of sortSeconds(wants.map((one) => one.second), near)) {
      const own = wants.filter((one) =>
        Math.abs(one.second - second) <= near && one.along.some(({ direction: { x, z } }) => x || z),
      );
      const before: Vector = found[found.length - 1]![1];
      if (own.length)
        found.push([second, level(pullMassPlace({ ...before, y: heightAt(second) }, own))]);
    }
    if (end ?? repeats) found.push([to, level(last)]);
    return found;
  }

  /** Where the mass would be if it went evenly between those places. */
  function lineAt(second: number): Vector {
    const next: number = lines.findIndex(([one]) => one >= second);
    if (next < 0) return lines[lines.length - 1]![1];
    const [until, place] = lines[next]!;
    const [since, before] = lines[Math.max(0, next - 1)]!;
    return until > since
      ? V.addScaled(before, V.subtract(place, before), (second - since) / (until - since))
      : place;
  }

  function leadRun(first: number, after: number, number: number): void {
    const own: readonly number[] = Array.from({ length: after - first }, (_, index) => first + index);
    const cycle: IMassCourse.IRepeat | null = repeats && first === 0 && after === stretches.length ? repeats : null;
    const nodes: ReadonlyMap<number, readonly (readonly [number, Vector])[]> = placeLoads(own, cycle);
    const pieces: Parameters<typeof solveMassLean>[0][number][] = [];
    const owners: { readonly stretch: number; readonly begin: number }[] = [];
    for (const index of own) {
      const stretch: IMassStretch = stretches[index]!;
      const joins: boolean = index > first && stretch.joins.length > 0;
      const zero: Vector = joins
        ? level(joinMass(stretch, { place: NONE, rate: NONE }, frame).place)
        : NONE;
      const kept: number = joins
        ? 1 - stretch.joins.reduce((sum, { mass }) => sum + mass, 0) / stretch.source.mass
        : 1;
      const speed: number = speedOf(index);
      const { inner, mass } = stretch.source;
      const cuts: readonly number[] = heights[index]
        ? listCuts(stretch, nodes.get(index)!.map(([second]) => second))
        : [stretch.begin, stretch.end];
      for (const [part, begin] of cuts.slice(0, -1).entries()) {
        const seconds: number = cuts[part + 1]! - begin;
        owners.push({ stretch: index, begin });
        const press: number = mass * speed * speed * heights[index]!;
        /** Exact parabola `[place, rate, bend]` of the load over `[begin, begin + seconds]`. */
        const read = (): readonly [Vector, Vector, Vector] => {
          const mid: number = begin + seconds / 2;
          const [nodePlace, nodeRate] = readNodeSegment(
            nodes.get(index)!,
            begin,
            mid,
          );
          if (!inner) return [nodePlace, nodeRate, NONE];
          const spot = Cubic.locateCurvePiece(
            inner.times,
            mid,
            "right",
            inner.repeats?.count ?? 1,
          );
          if (spot.outside) return [nodePlace, nodeRate, NONE];
          const u0: number =
            begin - Cubic.curveKnotSecond(inner.times, spot.piece, spot.pass);
          const { coefficients, width } = inner;
          const at0: number = 4 * (width * spot.piece);
          const at1: number = at0 + 4;
          const at2: number = at0 + 8;
          const toLoad = (raw: Vector): Vector => {
            const turn: Vector = frame.enter(raw);
            return { x: -turn.z / press, y: 0, z: turn.x / press };
          };
          const load0: Vector = toLoad({
            x: Cubic.cubicRate(coefficients, at0, u0),
            y: Cubic.cubicRate(coefficients, at1, u0),
            z: Cubic.cubicRate(coefficients, at2, u0),
          });
          const load1: Vector = toLoad({
            x: Cubic.cubicAcceleration(coefficients, at0, u0),
            y: Cubic.cubicAcceleration(coefficients, at1, u0),
            z: Cubic.cubicAcceleration(coefficients, at2, u0),
          });
          const load2: Vector = toLoad({
            x: 3 * coefficients[at0 + 3]!,
            y: 3 * coefficients[at1 + 3]!,
            z: 3 * coefficients[at2 + 3]!,
          });
          return [V.add(nodePlace, load0), V.add(nodeRate, load1), load2];
        };
        pieces.push({
          seconds,
          speed,
          load: heights[index] ? read() : null,
          kept: part ? 1 : kept,
          shift: part ? NONE : zero,
        });
      }
    }
    const tail: IMassStretch = stretches[after - 1]!;
    const speed: number = speedOf(after - 1);
    const stop: Vector = terminal();
    const written = solveMassLean(
      pieces,
      first === 0 && !cycle
        ? level(start.place)
        : comeTo(first, readNode(nodes.get(first)!, stretches[first]!.begin)),
      stop,
      cycle,
      close,
    );

    /**
     * A support at rest supplies the closing divergent component only where
     * motion has no stated continuation. A moving end asks for c + v / ω.
     * A stronger place-only row keeps its original boundary on that axis.
     *
     * @reference [Englsberger, section 5.3](https://mediatum.ub.tum.de/doc/1311519/1311519.pdf#page=68)
     */
    function terminal(): Vector {
      if (after === stretches.length && end)
        return V.addScaled(level(end.place), level(end.rate), 1 / speed);
      const support: Vector = readNode(nodes.get(after - 1)!, tail.end);
      if (after !== stretches.length || repeats) return support;
      const closing: readonly IMassWant[] = wants.filter(
        ({ second }: IMassWant): boolean => Math.abs(second - to) <= near,
      );
      type Along = IMassWant["along"][number];
      if (!closing.some(({ along }: IMassWant): boolean =>
        along.some(({ rate }: Along): boolean => rate !== undefined),
      ))
        return support;
      const at: Vector = { ...support, y: heightAt(to) };
      return level(pullMassPlace(at, closing.map(({ along, ...wish }: IMassWant): IMassWant => ({
        ...wish,
        along: along.map(({ direction, place, rate }: Along): Along => ({
          direction,
          place: rate === undefined ? V.dot(direction, at) : place + rate / speed,
        })),
      }))));
    }

    for (const index of own) {
      const mine = owners.flatMap(({ stretch, begin }, piece) =>
        (stretch === index ? [{ begin, read: written[piece]! }] : []),
      );
      const { begin, end: until } = stretches[index]!;
      const step: number = FINE / speedOf(index);
      const count: number = heights[index] ? Math.ceil((until - begin) / step) : 1;
      found[index] = {
        run: number,
        seconds: [
          ...mine.slice(1).map((one) => one.begin),
          ...Array.from({ length: count - 1 }, (_, part) => begin + ((until - begin) * (part + 1)) / count),
        ],
        read: (second, side) => {
          let piece: number = 0;
          while (
            piece + 1 < mine.length &&
            (side === "left" ? mine[piece + 1]!.begin < second : mine[piece + 1]!.begin <= second)
          ) ++piece;
          return mine[piece]!.read(second - mine[piece]!.begin);
        },
      };
    }
  }

  /**
   * Where a run begins that follows on supports of another kind.
   *
   * It begins over its load as long as the mass has had the time to get there from where it last was
   * known. Before that it has come as far as an even acceleration brings it, so a
   * support that lasts for a moment only does not throw the mass aside.
   */
  function comeTo(first: number, load: Vector): Vector {
    let known: number = first;
    while (known > 0 && !heights[known - 1] && stretches[known - 1]!.law === "borne") --known;
    if (known === first || repeats || (known > 0 && !heights[known - 1])) return load;
    const since: number = stretches[known]!.begin;
    const until: number = stretches[first]!.begin;
    const share: number = (until - since) / (TAKEN * Math.sqrt(heights[first]! / fall));
    if (share >= 1) return load;
    let point: IMassPoint = known === 0 ? start : found[known - 1]!.read(since, "left");
    for (let index: number = known; index <= first; ++index) {
      const stretch: IMassStretch = stretches[index]!;
      const before: number = index > known ? stretch.begin - stretches[index - 1]!.begin : 0;
      point = { place: V.addScaled(point.place, point.rate, before), rate: point.rate };
      if (index > 0 && stretch.joins.length > 0) point = joinMass(stretch, point, frame);
    }
    return level(V.addScaled(point.place, V.subtract(load, point.place), share * share));
  }

  /** The seconds of a stretch at which its load begins a new piece, with both ends. */
  function listCuts(
    { begin, end: until, source: { inner } }: IMassStretch,
    nodes: readonly number[],
  ): readonly number[] {
    return [
      begin,
      ...sortSeconds(
        [...nodes, ...(inner ? listCurveKnots(inner) : [])].filter(
          (second) => second > begin + near && second < until - near,
        ),
        near,
      ),
      until,
    ];
  }

  /** The nodes of the load in each stretch that has supports. */
  function placeLoads(
    own: readonly number[],
    cycle: IMassCourse.IRepeat | null,
  ): ReadonlyMap<number, readonly (readonly [number, Vector])[]> {
    const [first, final]: readonly [number, number] = [own[0]!, own[own.length - 1]!];
    const [initial, closing]: readonly [number, number] = [stretches[first]!.begin, stretches[final]!.end];
    const placed: Map<number, (readonly [number, Vector])[]> = new Map();
    for (const index of own) {
      if (!heights[index]) continue;
      const { begin, end: until } = stretches[index]!;
      const before = heights[index - 1] && index > first ? placed.get(index - 1) : undefined;
      const nodes: (readonly [number, Vector])[] = [
        [begin, before && takes(index, begin, "right", joined(index, before[before.length - 1]![1]))
          ? joined(index, before[before.length - 1]![1])
          : begin === initial && cycle
            ? beginCycle(cycle, final)
            : begin === from && !cycle
              ? place(index, begin, "right", level(start.place), "wished")
              : place(index, begin, "right", lineAt(begin), "inner")],
      ];
      for (const [second, wanted] of lines)
        if (second > begin + near && second < until - near)
          nodes.push([second, place(index, second, "right", wanted, "wished")]);
      nodes.push([until, endOf(index, until)]);
      placed.set(index, nodes);
    }
    const closed: Vector | null = cycle && placed.has(first)
      ? V.add(cycle.turn(placed.get(first)![0]![1]), cycle.shift)
      : null;
    if (closed && placed.has(final) && takes(final, closing, "left", closed))
      placed.get(final)!.splice(-1, 1, [closing, closed]);
    return placed;

    function endOf(index: number, second: number): Vector {
      if (second === to && !cycle)
        return place(index, second, "left", lineAt(second), end || wantedAt(second) ? "wished" : "kept");
      const rule = wantedAt(second) ? "wished" : "inner";
      if (index === final || !heights[index + 1] || stretches[index + 1]!.joins.length)
        return place(index, second, "left", lineAt(second), rule);
      const shared: Vector = clampBy(lineAt(second), [regionOf(index, second, "left"), regionOf(index + 1, second, "right")], rule);
      return takes(index, second, "left", shared)
        ? shared
        : place(index, second, "left", lineAt(second), rule);
    }
  }

  function wantedAt(second: number): boolean {
    return lines.slice(1).some(([one]) => Math.abs(one - second) <= near);
  }

  /** The load of a stretch with more mass, from that of the mass before. */
  function joined(index: number, load: Vector): Vector {
    const stretch: IMassStretch = stretches[index]!;
    return stretch.joins.length
      ? place(index, stretch.begin, "right", level(joinMass(stretch, { place: load, rate: NONE }, frame).place), "wished")
      : load;
  }

  /** Whether the supports of a stretch bear a load at a place. */
  function takes(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: Vector,
  ): boolean {
    const region: Region | null = regionOf(index, second, side);
    return !region || measureRegionReserve(region.whole, at, close).reserve >= -close;
  }

  /**
   * A cycle begins where its first and its last supports bear it, or, where they have no place in
   * common, over its first ones.
   */
  function beginCycle(
    { back, shift, turn }: IMassCourse.IRepeat,
    final: number,
  ): Vector {
    const own = regionOf(0, from, "right");
    const other = outlineAt(final, to, "left", V.add(turn(start.place), shift));
    const turned = (region: Region["whole"]): Region["whole"] => ({
      corners: region.corners.map(({ x, z }) => back({ x: x - shift.x, y: 0, z: z - shift.z })),
      sides: region.sides.map(({ x, z, most }) => {
        const side: Vector = back({ x, y: 0, z });
        return { x: side.x, z: side.z, most: most - x * shift.x - z * shift.z };
      }),
    });
    const shared: Vector = clampBy(level(start.place), [
      own,
      other && { whole: turned(other.whole), habit: other.habit && turned(other.habit) },
    ], "inner");
    return takes(0, from, "right", shared)
      ? shared
      : place(0, from, "right", level(start.place), "inner");
  }

  function place(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: Vector,
    rule: Parameters<typeof clampMassPlace>[2],
  ): Vector {
    return clampBy(at, [regionOf(index, second, side)], rule);
  }

  function clampBy(
    at: Vector,
    regions: readonly (Region | null)[],
    rule: Parameters<typeof clampMassPlace>[2],
  ): Vector {
    const { x, z } = clampMassPlace(at, regions.flatMap((one) => one ?? []), rule, close);
    return { x, y: 0, z };
  }

  function regionOf(index: number, second: number, side: AutoMovieCompilerSide): Region | null {
    const key: string = `${index}/${side}/${second}`;
    const known: Region | null | undefined = outlined.get(key);
    if (known !== undefined) return known;
    const region: Region | null = outlineAt(index, second, side, { ...lineAt(second), y: heightAt(second) });
    outlined.set(key, region);
    return region;
  }

  function outlineAt(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: Vector,
  ): Region | null {
    const stretch: IMassStretch = stretches[index]!;
    const outline = (habit: boolean) => outlineMassRegion(
      stretch,
      second,
      side,
      at,
      NONE,
      NONE,
      burdens(second, side, at),
      habit,
      world,
    );
    const whole = outline(false);
    return whole && {
      whole,
      habit: stretch.source.contacts.some(({ at: { habit } }) => habit) ? outline(true) : null,
    };
  }

  /** How fast a mass over a stretch runs away from its load, with the force that flights beside it ask for. */
  function speedOf(index: number): number {
    const { begin, end: until } = stretches[index]!;
    const height: number = heights[index]!;
    // A flight needs none. That of a second at one metre keeps the numbers in size.
    if (!height) return 1;
    const upward = (flight: number, side: 1 | -1): number => {
      const one: IMassStretch | undefined = stretches[flight];
      if (one?.law !== "free") return 0;
      const seconds: number = one.end - one.begin;
      return (heightAt(one.end) - heightAt(one.begin)) / seconds + (side * fall * seconds) / 2;
    };
    const gained: number = upward(index + 1, 1) - upward(index - 1, -1);
    return Math.sqrt(Math.max(fall, fall + gained / (until - begin)) / height);
  }
}

type Region = Parameters<typeof clampMassPlace>[1][number];

/** Where a load that goes straight between its nodes is at a second. */
function readNode(
  nodes: readonly (readonly [second: number, place: Vector])[],
  second: number,
): Vector {
  const next: number = Math.max(1, nodes.findIndex(([one]) => one >= second));
  const [since, before] = nodes[next - 1]!;
  const [until, after] = nodes[next]!;
  return V.addScaled(before, V.subtract(after, before), (second - since) / (until - since));
}

/** Value at `begin` and constant slope of the linear node segment spanning `mid`. */
function readNodeSegment(
  nodes: readonly (readonly [second: number, place: Vector])[],
  begin: number,
  mid: number,
): readonly [place: Vector, rate: Vector] {
  const found: number = nodes.findIndex(([one]) => one >= mid);
  const next: number = found < 0 ? nodes.length - 1 : Math.max(1, found);
  const [since, before] = nodes[next - 1]!;
  const [until, after] = nodes[next]!;
  const span: number = until - since;
  if (!(span > 0)) return [before, NONE];
  const rate: Vector = V.scale(V.subtract(after, before), 1 / span);
  return [V.addScaled(before, rate, begin - since), rate];
}
