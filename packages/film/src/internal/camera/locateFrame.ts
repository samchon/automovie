import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

/** World point of a requested frame, or of a place given along its own axes. Null when the sample does not hold it. */
export function locateFrame(
  sample: Pick<IAutoMoviePerformanceReader.ISample, "performers">,
  frame: IAutoMoviePerformanceReader.IFrameRequest,
  offset?: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  for (const subject of sample.performers) {
    if (subject.id !== frame.performer) continue;
    for (const candidate of subject.frames) {
      if (candidate.type !== frame.type || candidate.feature !== frame.feature ||
        candidate.path.length !== frame.path.length ||
        candidate.path.some((part: string, i: number): boolean => part !== frame.path[i])) continue;
      const { translation, rotation, scale } = candidate.world;
      return offset
        ? AutoMovieGeometryVector3.add(
            translation,
            AutoMovieGeometryQuaternion.rotateVector(rotation, {
              x: offset.x * scale.x,
              y: offset.y * scale.y,
              z: offset.z * scale.z,
            }),
          )
        : translation;
    }
  }
  return null;
}
