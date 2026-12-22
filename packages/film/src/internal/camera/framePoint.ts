import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";

export function framePoint(
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  key: object,
): IAutoMovieVector3 | null {
  const selected: ReturnType<typeof inputs.points.get> = inputs.points.get(key);
  if (!selected) return null;
  const { frame, offset } = selected;
  for (const subject of sample.performers) {
    if (subject.id !== frame.performer) continue;
    for (const candidate of subject.frames) {
      if (candidate.type !== frame.type || candidate.feature !== frame.feature ||
        candidate.path.length !== frame.path.length ||
        candidate.path.some((part: string, i: number): boolean => part !== frame.path[i])) continue;
      const { translation, rotation, scale } = candidate.world;
      return offset ? AutoMovieGeometryVector3.add(translation,
        AutoMovieGeometryQuaternion.rotateVector(rotation, {
          x: offset.x * scale.x, y: offset.y * scale.y, z: offset.z * scale.z,
        })) : translation;
    }
  }
  return null;
}
