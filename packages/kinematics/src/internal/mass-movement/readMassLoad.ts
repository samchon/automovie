import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IMassLoad } from "./IMassLoad";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";

/**
 * Tell what a movement asks of its contacts at one end of a short step, about the centre of its
 * mass there.
 *
 * By Newton and Euler it is the sum of `m (c'' - g)`, and about the centre that of
 * `m c x (c'' - g)` and of `s a x a''`, with `c` the centre of a part, `a` its principal axes and
 * `s` its spread along each. The second rates are those of the cubics through the places and rates
 * at both ends. A step without a length has none.
 *
 * @param seconds Length of the step.
 * @param last Whether it is read at the end of the step instead of its begin.
 */
export function readMassLoad(
  parts: readonly IMassPart[],
  gravity: Vector,
  begin: IMassReading,
  finish: IMassReading,
  seconds: number,
  last: boolean,
): IMassLoad & { readonly centre: Vector } {
  const { values } = last ? finish : begin;
  const vectorAt = (numbers: Float64Array, at: number): Vector => ({
    x: numbers[at]!,
    y: numbers[at + 1]!,
    z: numbers[at + 2]!,
  });
  const bends: Float64Array = begin.values.map((value, number) => {
    if (seconds === 0) return 0;
    const rise: number = (3 * (finish.values[number]! - value)) / seconds;
    const [leaves, comes]: readonly [number, number] = [
      begin.rates[number]!,
      finish.rates[number]!,
    ];
    return (
      (2 *
        (last
          ? leaves + 2 * comes - rise
          : rise - 2 * leaves - comes)) /
      seconds
    );
  });
  const mass: number = parts.reduce((sum, part) => sum + part.mass, 0);
  const none: Vector = { x: 0, y: 0, z: 0 };
  const centre: Vector = parts.reduce(
    (sum, part, index) =>
      V.addScaled(sum, vectorAt(values, 12 * index), part.mass / mass),
    none,
  );
  let [force, moment]: readonly [Vector, Vector] = [none, none];
  for (const [index, { mass: own, spread }] of parts.entries()) {
    const at: number = 12 * index;
    const push: Vector = V.scale(
      V.subtract(vectorAt(bends, at), gravity),
      own,
    );
    force = V.add(force, push);
    moment =
      V.add(moment, V.cross(V.subtract(vectorAt(values, at), centre), push));
    for (const [axis, name] of (["x", "y", "z"] as const).entries())
      moment = V.addScaled(
        moment,
        V.cross(
          vectorAt(values, at + 3 + 3 * axis),
          vectorAt(bends, at + 3 + 3 * axis),
        ),
        spread[name],
      );
  }
  return { force, moment, centre };
}
