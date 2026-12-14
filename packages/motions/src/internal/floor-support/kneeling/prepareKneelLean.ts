import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ROUND } from "./prepare-kneel-lean/ROUND";
import { SPARE } from "./prepare-kneel-lean/SPARE";
import { required } from "./required";

/**
 * The forward tilt of the pelvis that keeps the legs inside the hips'
 * extension range while a foot stands far behind: people lean the trunk
 * forward as they step back into a lunge, because the hip extends only about
 * 30 degrees against the pelvis.
 * Parameter body: The body.
 * Parameter hips: The hip joints, world metres.
 * Parameter ankles: The ankles, world metres.
 * Parameter forward: The heading's unit vector.
 * Parameter weight: Share of the rounding width at the step key. At
 * standing and kneeling keys the exact zero tilt must meet the fixed pose.
 * Returns: Degrees, never negative.
 */
export function prepareKneelLean(
  body: IAutoMovieMotionHumanBody,
  forward: IAutoMovieVector3,
): (
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  weight?: number,
) => number {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  // The leg's lengths, their squares and the thigh's double, the same at
  // every read.
  const reach: number = m.thigh + m.shank;
  const thighSquare: number = m.thigh * m.thigh;
  const shankSquare: number = m.shank * m.shank;
  const thighDouble: number = 2 * m.thigh;
  // Each hip's extension range, the table's limit sign flipped.
  const ranges: Record<AutoMovieHumanSide, number> = {
    left: -required("leftUpperLeg", "extension"),
    right: -required("rightUpperLeg", "extension"),
  };
  return (
    hips: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    weight: number = 1,
  ): number => {
    let most: number = -Infinity;
    for (const side of ["left", "right"] as const) {
      const range: number = ranges[side];
      const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        ankles[side],
        hips[side],
      );
      const length: number = Math.max(
        1e-6,
        Math.min(reach, AutoMovieEngineVector3.length(to)),
      );
      const line: number = Math.atan2(
        -AutoMovieEngineVector3.dot(to, forward),
        -to.y,
      );
      const inside: number = Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (thighSquare + length * length - shankSquare) /
              (thighDouble * length),
          ),
        ),
      );
      most = Math.max(
        most,
        ((line - inside) * 180) / Math.PI - (range - SPARE),
      );
    }
    // A smooth maximum with zero: (x + sqrt(x^2 + w^2)) / 2 leaves x past the
    // corner and reaches w / 2 at it.
    const width: number = ROUND * weight;
    return (most + Math.sqrt(most * most + width * width)) / 2;
  };
}
