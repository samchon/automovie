import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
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
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";

/**
 * A coordinate less what a coupling of any law gives it.
 *
 * Over a span each leader stays between its control values, and the coupling bounds its follower
 * over the box of them. The bound comes nearer with the length of the span.
 */
export function sourceLed(
  { motion, staging }: IMeasureContext,
  number: number,
  { coupling, follower, leaders }: ILedCoordinate,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const { rig } = staging.bodies[number]!;
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const lessAt = (read: (coordinate: number) => number): number => {
    const values: Float64Array = new Float64Array(rig.coordinates.length);
    for (const leader of leaders) values[leader] = read(leader);
    return read(follower) -
      Room.followerOf(rig, coupling, follower, values)!.value;
  };
  return {
    unit: rig.coordinates[follower]!.unit,
    cuts: [...coordinateKnots(motion, body, [follower, ...leaders], interval), ...existenceEdges(body)],
    enclose: (start, end) => {
      const absent = missingBody(body, start, "right");
      if (absent) return absent;
      const controls: ReadonlyMap<number, readonly number[]> = new Map(
        [follower, ...leaders].map((one) => [one, monomialControls(coordinateCubic(motion, body, one, start), end - start)]),
      );
      const [from, to] = [new Float64Array(rig.coordinates.length), new Float64Array(rig.coordinates.length)];
      for (const [one, values] of controls)
        [from[one], to[one]] = controlRange(values);
      const { least, most } = Room.boundsOf(rig, coupling, follower, from, to)!;
      return rangeOf({
        least: from[follower]! - most, most: to[follower]! - least,
        first: lessAt((one) => controls.get(one)![0]!), last: lessAt((one) => controls.get(one)![3]!),
      }, "proof");
    },
    read: (second, side) =>
      missingBody(body, second, side) ?? instantRange(lessAt((one) => coordinateValue(motion, body, one, second, side))),
  };
}
