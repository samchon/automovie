import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ballOfSwing } from "../motion-measuring/ballOfSwing";
import type { INumberRates } from "./INumberRates";
import { PRODUCT_WAYS } from "./PRODUCT_WAYS";
import { multiplyVariation } from "./multiplyVariation";
import { rootVariation } from "./rootVariation";
import { tableVariation } from "./tableVariation";
import { turnVariation } from "./turnVariation";

/**
 * Bound the value that a coupling gives to its follower, and its first to fourth rate, over a part in
 * which no leader has a knot.
 *
 * Each law is written out by the product and the chain rule. A corner of a table inside the part leaves
 * the first rate alone, and so does a ball that can stand in the direction from which its swing is read.
 *
 * @param read Gives what is known of a leader over the part.
 * @param seconds Length of the part.
 * @returns `null` for a coupling that gives no value to one coordinate.
 */
export function lawVariation(
  rig: IAutoMovieResolvedRig,
  coupling: IAutoMovieResolvedRig.ICoupling,
  follower: number,
  read: (coordinate: number) => INumberRates,
  seconds: number,
): Float64Array | null {
  if (coupling.type === "table")
    return tableVariation({ rows: coupling.rows, repeats: coupling.repeats === true }, read(coupling.leader));
  if (coupling.type === "rod") return rodVariation(coupling, read(coupling.leader).rates);
  if (coupling.type === "swing")
    return swingVariation(rig, coupling, read(coupling.ball), read(coupling.ball + 1), seconds);
  if (coupling.type !== "sum") return null;
  const { coordinates, factors, tables, times } = coupling;
  const own: number = coordinates.indexOf(follower);
  const sum: Float64Array = Float64Array.of(Math.abs(coupling.most / factors[own]!), 0, 0, 0, 0);
  for (const [slot, coordinate] of coordinates.entries()) {
    const share: number = Math.abs(factors[slot]! / factors[own]!);
    if (slot === own || share === 0) continue;
    const table: IAutoMovieResolvedRig.IRows | null = tables?.[slot] ?? null;
    const leads: INumberRates = read(coordinate);
    const term: Float64Array = table === null ? leads.rates : tableVariation(table, leads);
    const by: number = times?.[slot] ?? -1;
    const whole: Float64Array = by < 0 ? term : multiplyVariation(term, read(by).rates);
    for (let order: number = 0; order < sum.length; ++order) sum[order]! += share * whole[order]!;
  }
  return sum;
}

/**
 * The slide lies at `crank cos t + sqrt(rod^2 - (crank sin t - offset)^2)`, less its farthest place. The rod is
 * longer than crank and offset together, so the root has a least value.
 */
function rodVariation(
  { crank, rod, offset }: IAutoMovieResolvedRig.IRod,
  leads: Float64Array,
): Float64Array {
  // A sine and a cosine change as a turn does.
  const turned: Float64Array = turnVariation(leads.map(AutoMovieGeometryMath.radians));
  const beside: Float64Array = turned.map(
    (rate: number, order: number): number => crank * rate + (order === 0 ? Math.abs(offset) : 0),
  );
  const farthest: number = beside[0]!;
  const square: Float64Array = multiplyVariation(beside, beside);
  square[0] = rod * rod;
  const along: Float64Array = rootVariation(square, Math.sqrt((rod - farthest) * (rod + farthest)));
  return turned.map((rate: number, order: number): number => crank * rate + along[order]!);
}

/** The follower reads a table at the angle between a direction and the axis that the ball swings. */
function swingVariation(
  rig: IAutoMovieResolvedRig,
  { ball, from, rows }: IAutoMovieResolvedRig.ISwing,
  x: INumberRates,
  y: INumberRates,
  seconds: number,
): Float64Array {
  const { add, cross, dot, length, scale } = AutoMovieGeometryVector3;
  const { atan2, degrees, hypot, radians, sin } = AutoMovieGeometryMath;
  const turned: Float64Array = turnVariation(
    x.rates.map((rate: number, order: number): number => radians(hypot(rate, y.rates[order]!))),
  );
  const { axis, side } = ballOfSwing(rig, ball);
  const direction: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.fromAxisAngleVector(
      add(scale(side, radians(x.begin)), scale(cross(axis, side), radians(y.begin))),
    ),
    axis,
  );
  const begin: number = atan2(length(cross(from, direction)), dot(from, direction));
  // The angle between two directions changes by no more than the way of either.
  const way: number = turned[1]! * seconds;
  const [least, greatest]: readonly [number, number] = [
    Math.max(0, begin - way),
    Math.min(Math.PI, begin + way),
  ];
  const sine: number = Math.max(0, Math.min(sin(least), sin(greatest)));
  const angle: Float64Array = Float64Array.of(greatest, turned[1]!, 0, 0, 0);
  // The cosine of the angle is a dot product, so its rates are those of the turn. Every rate of the
  // cosine is `-sine` times the one of the angle, with the products of lower ones.
  const sines: Float64Array = Float64Array.of(1, 0, 0, 0, 0);
  const cosines: Float64Array = Float64Array.of(1, turned[1]!, turned[2]!, turned[3]!, turned[4]!);
  for (let order: number = 2; order <= 4; ++order) {
    const before: number = order - 1;
    let change: number = 0;
    for (let j: number = 0; j < before; ++j)
      change += PRODUCT_WAYS[before - 1]![j]! * cosines[j]! * angle[before - j]!;
    sines[before] = change;
    let sum: number = cosines[order]!;
    for (let j: number = 1; j < order; ++j)
      sum += PRODUCT_WAYS[before]![j]! * sines[j]! * angle[order - j]!;
    angle[order] = sum === 0 ? 0 : sine > 0 ? sum / sine : Infinity;
  }
  return tableVariation(
    { rows, repeats: false },
    {
      begin: degrees(begin),
      least: degrees(least),
      greatest: degrees(greatest),
      rates: angle.map(degrees),
    },
  );
}
