import type {
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion";
import type { ISwivelJointRead } from "./ISwivelJointRead";
import type { ISwivelReadingCone } from "./ISwivelReadingCone";
import type { SwivelReadInput } from "./SwivelReadInput";
import type { SwivelReadingAxis } from "./SwivelReadingAxis";
import { readAngle } from "./readAngle";

export function prepareSwivelReadingCone(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
): (
  reading: Record<SwivelReadingAxis, SwivelReadInput>,
) => ISwivelReadingCone | null {
  if (
    typeof constraint.swingDeg !== "number" ||
    (frame?.flexion?.neutral ?? 0) !== 0 ||
    (frame?.abduction?.neutral ?? 0) !== 0
  )
    return (): null => null;
  const held: number =
    2 *
    (1 + Math.cos(constraint.swingDeg * DEG2RAD));
  return (
    reading: Record<SwivelReadingAxis, SwivelReadInput>,
  ): ISwivelReadingCone | null => {
    const flexion: ISwivelJointRead = readAngle(reading.flexion);
    const abduction: ISwivelJointRead = readAngle(reading.abduction);
    if (flexion.type === "outer" && abduction.type === "middle")
      return { middle: abduction.sine, outer: flexion.x, held };
    if (abduction.type === "outer" && flexion.type === "middle")
      return { middle: flexion.sine, outer: abduction.x, held };
    return null;
  };
}
