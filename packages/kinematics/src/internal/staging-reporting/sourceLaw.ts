import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieRigRange,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { controlRange } from "../motion-measuring/controlRange";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import { instantRange } from "../motion-measuring/instantRange";
import { missingBody } from "../motion-measuring/missingBody";
import { monomialControls } from "../motion-measuring/monomialControls";
import { rangeOf } from "../motion-measuring/rangeOf";

/**
 * Any number of some coordinates of one body.
 *
 * Over a span each coordinate stays between its control values, and the law bounds its number over
 * the box of them. The bound comes nearer with the length of the span.
 */
export function sourceLaw(
  { motion }: IMeasureContext,
  number: number,
  unit: AutoMovieStagingUnit,
  coordinates: readonly number[],
  { valueOf, boundsOf }: ILaw,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const fill = (read: (coordinate: number) => number): Float64Array => {
    const values: Float64Array = new Float64Array(body.rig.coordinates.length);
    for (const one of coordinates) values[one] = read(one);
    return values;
  };
  return {
    unit,
    cuts: [
      ...coordinateKnots(motion, body, coordinates, interval),
      ...existenceEdges(body),
    ],
    enclose: (start, end) => {
      const absent = missingBody(body, start, "right");
      if (absent) return absent;
      const controls: ReadonlyMap<number, readonly number[]> = new Map(
        coordinates.map((one) => [one, monomialControls(coordinateCubic(motion, body, one, start), end - start)]),
      );
      const bounds = (side: 0 | 1): Float64Array =>
        fill((one) => controlRange(controls.get(one)!)[side]);
      return rangeOf(
        {
          ...boundsOf(bounds(0), bounds(1)),
          first: valueOf(fill((one) => controls.get(one)![0]!)),
          last: valueOf(fill((one) => controls.get(one)![3]!)),
        },
        "proof",
      );
    },
    read: (second, side) =>
      missingBody(body, second, side) ??
      instantRange(
        valueOf(fill((one) => coordinateValue(motion, body, one, second, side))),
      ),
  };
}

/** A number of the coordinates of a rig, each by its place in the list. */
interface ILaw {
  /** Its value. */
  readonly valueOf: (values: Float64Array) => number;

  /** Bounds of it while each coordinate lies between two values. */
  readonly boundsOf: (
    from: Float64Array,
    to: Float64Array,
  ) => IAutoMovieRigRange;
}
