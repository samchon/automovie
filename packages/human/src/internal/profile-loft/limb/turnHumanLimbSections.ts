import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Turn the sections of a limb about their front axis onto a line across it. The
 * knuckles and the balls of the toes lie on such a line, and the skin ends along
 * it.
 *
 * @param line Way across the limb in the direction of the side axis.
 */
export function turnHumanLimbSections(
  frame: (place: number) => IHumanRigFrame, { from, to }: IHumanLimbForm.ILean, line: AutoMovieVector3Tuple,
): (place: number) => IHumanRigFrame {
  const end: IHumanRigFrame = frame(to);
  const whole: number = AutoMovieGeometryMath.atan2(
    V.dot(line, end.along),
    V.dot(line, end.side),
  );
  return (place) => {
    const { origin, side, front, along } = frame(place);
    const angle: number = whole *
      U.smoothstepBetween(0, 1, (place - from) / (to - from));
    const [c, s]: [number, number] = [
      AutoMovieGeometryMath.cos(angle),
      AutoMovieGeometryMath.sin(angle),
    ];
    return {
      origin,
      front,
      side: V.combine([
        [c, side],
        [s, along],
      ]),
      along: V.combine([
        [c, along],
        [-s, side],
      ]),
    };
  };
}
