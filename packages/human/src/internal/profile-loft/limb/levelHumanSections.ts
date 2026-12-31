import {
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { frameHumanLimb } from "./frameHumanLimb";

/**
 * Lay the lower sections of a limb level, as the tapes and calipers round them are, and turn them from there to those
 * across its bones.
 *
 * @param frame Sections across the bones of a limb that runs up.
 */
export function levelHumanSections(
  frame: (place: number) => IHumanRigFrame, { until, turned }: NonNullable<IHumanLimbForm.IReach["level"]>,
): ReturnType<typeof frameHumanLimb> {
  const read = (place: number): IHumanRigFrame => {
    if (place >= turned) return frame(place);
    const { origin, along, front }: IHumanRigFrame = frame(place);
    const share: number = place <= until
      ? 0
      : AutoMovieGeometryUnitStepOperations.smoothstep(
          (place - until) / (turned - until),
        );
    const up: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.combine([
        [share, along],
        [1 - share, [0, 1, 0]],
      ]),
    )!;
    const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.sub(front, AutoMovieGeometrySolidVector.scale(up, AutoMovieGeometrySolidVector.dot(front, up))),
    )!;
    return { origin, along: up, front: ahead, side: AutoMovieGeometrySolidVector.cross(up, ahead) };
  };
  return Object.assign(read, {
    ahead: (point: AutoMovieVector3Tuple, place: number): number => {
      const { origin, along }: IHumanRigFrame = read(place);
      return AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(point, origin));
    },
  });
}
