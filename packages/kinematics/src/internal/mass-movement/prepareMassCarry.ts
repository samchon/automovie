import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassLean } from "./IMassLean";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import { placeStretchContacts } from "./placeStretchContacts";
import { prepareContactCarry } from "./prepareContactCarry";

const NONE: Vector = { x: 0, y: 0, z: 0 };
const REST: IMassPoint = { place: NONE, rate: NONE };

/** Upright part of a normal below which a plane is a wall, along which nothing rises by going on. */
const WALL: number = 1e-3;

/** Least part of the length of a swing that is left of its height at the greatest swing. */
const SWUNG: number = 0.1;

/**
 * Tell how far what bears a mass has carried it, without any key.
 *
 * With a base that is the base, and over even ground the way on which it balances there. Else a
 * mass goes with its contacts, or with the groups that hold it. Once its level way is known, its
 * height goes along the plane on which it slides or rolls, and along the arc of a swing. One that is
 * borne goes up and down with what the joints do over its root. In the air nothing carries it.
 *
 * @param level The level way, or `null` while that is still asked for.
 * @param leans The ways on which it balances, by stretch.
 * @param leaders The ways of the groups that were laid before, by their number.
 */
export function prepareMassCarry(
  { stretches, start, base }: IMassCourse,
  { frame }: Pick<IMassWorld, "frame">,
  level: IMassTrack | null,
  leans: readonly (IMassLean | null)[],
  leaders: readonly (IMassLaid | undefined)[],
): (stretch: number, second: number, side: AutoMovieCompilerSide) => IMassPoint {
  if (base) return (_, second, side) => {
    const [place, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
    Cubic.readStagedCurve(base, second, side, place, rate);
    return {
      place: frame.enter({ x: place[0]!, y: place[1]!, z: place[2]! }),
      rate: frame.enter({ x: rate[0]!, y: rate[1]!, z: rate[2]! }),
    };
  };

  const own = stretches.map((stretch, index) => {
    const lean: IMassLean | null = level ? null : leans[index]!;
    if (lean) return carryLeant(lean, stretch);
    const alone = carryAlone(stretch);
    const { law, begin, source: { rise } } = stretch;
    if (!level || law !== "borne" || !rise) return alone;
    const from: Vector = readRise(rise, begin, "right").place;
    return (second: number, side: AutoMovieCompilerSide): IMassPoint => {
      const [{ place, rate }, risen]: readonly IMassPoint[] = [alone(second, side), readRise(rise, second, side)];
      return { place: V.add(place!, V.subtract(risen!.place, from)), rate: V.add(rate!, risen!.rate) };
    };
  });
  const before: Vector[] = [];
  let sum: Vector = NONE;
  for (const [index, { end }] of stretches.entries()) {
    before.push(sum);
    sum = V.add(sum, own[index]!(end, "left").place);
  }
  return (index, second, side) => {
    const { place, rate }: IMassPoint = own[index]!(second, side);
    return { place: V.add(before[index]!, place), rate };
  };

  /** How the joints place the mass over its root. */
  function readRise(rise: IAutoMovieStagedCurve, second: number, side: AutoMovieCompilerSide): IMassPoint {
    const [place, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
    Cubic.readStagedCurve(rise, second, side, place, rate);
    return {
      place: frame.enter({ x: place[0]!, y: place[1]!, z: place[2]! }),
      rate: frame.enter({ x: rate[0]!, y: rate[1]!, z: rate[2]! }),
    };
  }

  function carryLeant(
    { read }: IMassLean,
    { begin }: IMassStretch,
  ): (second: number, side: AutoMovieCompilerSide) => IMassPoint {
    const from: Vector = read(begin, "right").place;
    return (second, side) => {
      const { place, rate }: IMassPoint = read(second, side);
      return { place: V.subtract(place, from), rate };
    };
  }

  /** What one stretch adds since its begin. */
  function carryAlone(
    stretch: IMassStretch,
  ): (second: number, side: AutoMovieCompilerSide) => IMassPoint {
    const { law, begin, holders, source: { contacts } } = stretch;
    if (law === "free") return () => REST;
    if (law === "borne") {
      if (contacts.length) return prepareContactCarry(stretch, frame);
      const known: readonly IMassLaid[] = holders.flatMap(
        (holder) => leaders[holder] ?? [],
      );
      const from: readonly Vector[] = known.map(
        (one) => one.read(begin, "right").place,
      );
      return (second, side) => known.reduce<IMassPoint>(
        (total, one, index) => {
          const { place, rate }: IMassPoint = one.read(second, side);
          return {
            place: V.addScaled(total.place, V.subtract(place, from[index]!), 1 / known.length),
            rate: V.addScaled(total.rate, rate, 1 / known.length),
          };
        },
        REST,
      );
    }
    if (!level) return () => REST;
    const from: Vector = level.read(begin, "right").place;
    const placed = placeStretchContacts(stretch, begin, "right");
    if (law === "swings") {
      const pivot: Vector = V.mean(
        placed.flatMap(({ corners }) => corners.map(frame.enter)),
      );
      const [x, z]: readonly [number, number] = [from.x - pivot.x, from.z - pivot.z];
      const drop: number = pivot.y - start.place.y;
      const square: number = x * x + z * z + drop * drop;
      const least: number = SWUNG * SWUNG * square;
      return (second, side) => {
        const { place, rate }: IMassPoint = level.read(second, side);
        const [a, b]: readonly [number, number] = [place.x - pivot.x, place.z - pivot.z];
        const left: number = Math.sqrt(Math.max(least, square - a * a - b * b));
        return {
          place: { x: 0, y: drop - left, z: 0 },
          rate: { x: 0, y: (a * rate.x + b * rate.z) / left, z: 0 },
        };
      };
    }
    const normal: Vector = V.mean(
      placed.map((one) => (one.normal ? frame.enter(one.normal) : NONE)),
    );
    const rise = (way: Vector): number => (Math.abs(normal.y) > WALL
      ? -(normal.x * way.x + normal.z * way.z) / normal.y
      : 0);
    return (second, side) => {
      const { place, rate }: IMassPoint = level.read(second, side);
      return {
        place: { x: 0, y: rise(V.subtract(place, from)), z: 0 },
        rate: { x: 0, y: rise(rate), z: 0 },
      };
    };
  }
}
