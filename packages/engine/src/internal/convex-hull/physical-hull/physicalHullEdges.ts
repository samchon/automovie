import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Every distinct hull edge once, as its two corner points.
 *
 * Edges follow the order the face loops first walk them.
 */
export function physicalHullEdges(
  hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "faces">,
): [IAutoMovieVector3, IAutoMovieVector3][] {

  const segments: [IAutoMovieVector3, IAutoMovieVector3][] = [];
  for (const face of hull.faces)
    face.loop.forEach((from: IAutoMovieVector3, at: number): void => {
      const to: IAutoMovieVector3 = face.loop[(at + 1) % face.loop.length]!;
      const walked: boolean = segments.some(
        ([start, end]: [IAutoMovieVector3, IAutoMovieVector3]): boolean =>
          (start === from && end === to) || (start === to && end === from),
      );
      if (!walked) segments.push([from, to]);
    });
  return segments;
}
