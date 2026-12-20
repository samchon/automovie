import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { stretchHumanFootDirection } from "../segment-lengths/stretchHumanFootDirection";

/**
 * Transport both calipers of the first exposed toe section through the
 * carrier's longitudinal and transverse foot stretch in its local frame.
 */
export function carryHumanToeCalipers(
  scale: AutoMovieVector2Tuple,
  fields: IAutoMovieHumanNativeFields.ILengths,
  zero: IAutoMovieHumanNativeFields.ILengths,
  axes: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple],
  foot: IAutoMovieHumanSegmentFrame,
  toe: IAutoMovieHumanConicLoft.IFamily,
): AutoMovieVector2Tuple {
  const station: number | undefined = toe.knots[1] ?? toe.knots[0];
  if (station === undefined) throw new Error("missing toe section " + toe.name);
  const section: IAutoMovieLoftSectionFrame = humanConicLoftAxis(toe).at(
    station,
  );
  function carried(direction: AutoMovieVector3Tuple): number {
    return stretchHumanFootDirection(
      fields,
      zero,
      axes,
      humanSegmentFrameToLocal(
        foot,
        AutoMovieGeometrySolidVector.add(foot.origin, direction),
      ),
    );
  }
  return [scale[0] * carried(section.u), scale[1] * carried(section.v)];
}
