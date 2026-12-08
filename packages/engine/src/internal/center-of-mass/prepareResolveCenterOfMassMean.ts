import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

export function prepareResolveCenterOfMassMean(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (
  read: (
    segment: IAutoMovieResolveCenterOfMass.ISegment,
    index: number,
  ) => IAutoMovieVector3,
) => IAutoMovieVector3 {
  return (
    read: (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
      index: number,
    ) => IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let i: number = 0; i < model.segments.length; i++) {
      const s: IAutoMovieResolveCenterOfMass.ISegment = model.segments[i]!;
      const p: IAutoMovieVector3 = read(s, i);
      x += s.mass * p.x;
      y += s.mass * p.y;
      z += s.mass * p.z;
    }
    return { x: x / model.mass, y: y / model.mass, z: z / model.mass };
  };
}
