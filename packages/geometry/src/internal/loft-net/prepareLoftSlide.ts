import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { placeOnStand } from "./placeOnStand";
import { readLoftTable } from "./readLoftTable";
import { rescaleLoftStation } from "./rescaleLoftStation";

/**
 * Prepare moving places over the skin of a part, along it by a length and round it by a share.
 *
 * A place that moves this way stays on the skin, however the part bends. Places count along
 * on the scale of the sketches' places, as those of a net do.
 */
export function prepareLoftSlide(stand: ILoftStand): {
  /** Way once round the part at a place along it, at least a cell. */
  readonly girth: (along: number) => number;
  /** Lengths from a place along the part back to its first tip and on to its last. A ring has none. */
  readonly range: (along: number) => readonly [back: number, forth: number];
  /** 1 where the ways along and round and the one out of the skin stand as x, y and z do, and -1 where they stand the other way. */
  readonly hand: 1 | -1;
  /** Physical changes per length and per full turn at a foot on the resized chart. */
  readonly differential: (foot: ILoftPlace) => readonly [axis: Vector, turn: Vector];
  /** The place that a length along and a share round lead to from another. */
  readonly slide: (
    along: number,
    turn: number,
    length: number,
    share: number,
  ) => ILoftPlace;
  /** Length along and share round from a place to another, the shorter way round. */
  readonly between: (
    along: number,
    turn: number,
    to: ILoftPlace,
  ) => readonly [length: number, share: number];
  /** The same from one place to many others, with what depends on the place read once. */
  readonly from: (along: number, turn: number) => (to: ILoftPlace) => readonly [length: number, share: number];
  /** Directions along and round at a place, each with a length of one. */
  readonly ways: (
    along: number,
    turn: number,
  ) => readonly [ahead: Vector, round: Vector];
  /** Shares of the ways along and round in a direction that touches the skin at a place, with a length of one. */
  readonly split: (
    at: ILoftPlace,
    way: Vector,
  ) => readonly [along: number, round: number];
} {
  const { chart, part: { solid } } = stand;
  const { stations } = chart;
  const { lengths, girths } = stand.rows;
  const whole: number = lengths[lengths.length - 1]!;
  const wrap = (value: number, period: number): number => (solid.period
    ? value - period * Math.floor(value / period)
    : value);
  const stationOf = (along: number): number => wrap(
    rescaleLoftStation(solid, along, true),
    solid.period,
  );
  const lengthOf = (along: number): number => readLoftTable(
    stations,
    lengths,
    stationOf(along),
  );
  const girth = (along: number): number => Math.max(
    solid.detail,
    readLoftTable(stations, girths, stationOf(along)),
  );
  const slide = (
    along: number,
    turn: number,
    length: number,
    share: number,
  ): ILoftPlace => {
    if (length === 0) return placeOnStand(stand, along, turn + share);
    const station: number = readLoftTable(
      lengths,
      stations,
      wrap(lengthOf(along) + length, whole),
    );
    return placeOnStand(
      stand,
      rescaleLoftStation(solid, station, false),
      turn + share,
    );
  };
  const from = (along: number, turn: number): (to: ILoftPlace) => readonly [number, number] => {
    const start: number = lengthOf(along);
    return ({ station, turn: to }) => {
      const length: number = readLoftTable(stations, lengths, wrap(station, solid.period)) - start;
      const share: number = to - turn;
      return [solid.period ? length - whole * Math.round(length / whole) : length, share - Math.round(share)];
    };
  };
  const step: number = NEAR * solid.detail;
  const chords = (along: number, turn: number, share: number): readonly [Vector, Vector] => {
    const minus = (
      { at: [a, b, c] }: ILoftPlace,
      { at: [x, y, z] }: ILoftPlace,
    ): Vector => [a - x, b - y, c - z];
    return [
      minus(slide(along, turn, step, 0), slide(along, turn, -step, 0)),
      minus(slide(along, turn, 0, share), slide(along, turn, 0, -share)),
    ];
  };
  const waysAt = (along: number, turn: number): readonly [Vector, Vector] => {
    const [axis, round] = chords(along, turn, step / girth(along));
    return [unit(axis), unit(round)];
  };
  const middle: number = rescaleLoftStation(
    solid,
    readLoftTable(lengths, stations, whole / 2),
    false,
  );
  const [[a, b, c], [x, y, z]] = waysAt(middle, 0);
  return {
    girth, slide, ways: waysAt,
    differential: ({ station, turn }) => {
      const along = rescaleLoftStation(solid, station, false);
      const share = step / girth(along);
      const [axis, round] = chords(along, turn, share);
      const s = lengthOf(along);
      const span = solid.period ? 2 * step : Math.min(step, s) + Math.min(step, whole - s);
      const per = ([x, y, z]: Vector, size: number): Vector => size > 0 ? [x / size, y / size, z / size] : [0, 0, 0];
      return [per(axis, span), per(round, 2 * share)];
    },
    hand: inner([b * z - c * y, c * x - a * z, a * y - b * x], placeOnStand(stand, middle, 0).normal) < 0 ? -1 : 1,
    range: (along) => {
      if (solid.period) return [-Infinity, Infinity];
      const length: number = lengthOf(along);
      return [-length, whole - length];
    },
    from,
    between: (along, turn, to) => from(along, turn)(to),
    split: ({ station, turn }, way) => {
      const [ahead, round] = waysAt(rescaleLoftStation(solid, station, false), turn);
      // The way is a sum of both, which need not cross squarely.
      const [p, q, r]: Vector = [inner(ahead, ahead), inner(ahead, round), inner(round, round)];
      const [d, e]: [number, number] = [inner(ahead, way), inner(round, way)];
      const [u, v]: [number, number] = [r * d - q * e, p * e - q * d];
      const size: number = Math.sqrt(u * u + v * v) || 1;
      return [u / size, v / size];
    },
  };
}

/** Half of the way over which the directions on a skin are taken, in its cells. ESTIMATE: far above rounding, and a skin turns little on it. */
const NEAR: number = 0.1;

type Vector = readonly [number, number, number];

const unit = ([x, y, z]: Vector): Vector => {
  const size: number = hypotBinary64(x, y, z) || 1;
  return [x / size, y / size, z / size];
};

const inner = ([a, b, c]: Vector, [x, y, z]: Vector): number => a * x +
  b * y +
  c * z;
