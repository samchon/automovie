import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations as Room,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigJointBall,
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
 * How far a swing goes toward the measured border of its ball: its angle from the pole over the
 * greatest one at the same azimuth, which is widened by an allowance. It is 1 on that border.
 *
 * Over a span both values of the swing stay in the box of their control values. The border is
 * bounded over the circle around that box.
 *
 * @param first Number of the coordinate `x` of the swing.
 * @param allowance Degrees by which the border may be passed.
 */
export function sourceBorder(
  { motion }: IMeasureContext,
  number: number,
  ball: IAutoMovieRigJointBall,
  first: number,
  allowance: number,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const swing: readonly [number, number] = [first, first + 1];
  const shareAt = (
    x: number,
    y: number,
    reach: number,
  ): readonly [least: number, most: number] => {
    const { angle, most }: Room.IBorderRoom = Room.borderAround(
      ball,
      x,
      y,
      reach,
    )!;
    return [
      angle.least / (most.most + allowance),
      angle.most / (most.least + allowance),
    ];
  };
  return {
    unit: "share",
    cuts: [...coordinateKnots(motion, body, swing, interval), ...existenceEdges(body)],
    enclose: (start, end) => {
      const absent = missingBody(body, start, "right");
      if (absent) return absent;
      const controls: readonly (readonly number[])[] = swing.map((one) => monomialControls(coordinateCubic(motion, body, one, start), end - start));
      const [[left, right], [low, high]] = [controlRange(controls[0]!), controlRange(controls[1]!)];
      const [least, most] = shareAt((left + right) / 2, (low + high) / 2, AutoMovieGeometryMath.hypot(right - left, high - low) / 2);
      const at = (slot: number): number => shareAt(controls[0]![slot]!, controls[1]![slot]!, 0)[1];
      return rangeOf({ least, most, first: at(0), last: at(3) }, "proof");
    },
    read: (second, side) =>
      missingBody(body, second, side) ??
      instantRange(shareAt(coordinateValue(motion, body, first, second, side), coordinateValue(motion, body, first + 1, second, side), 0)[1]),
  };
}
