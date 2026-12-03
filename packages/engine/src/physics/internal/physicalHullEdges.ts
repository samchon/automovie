import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Every distinct edge of a hull, once, as the pair of its two corner points in
 * the order the faces' loops first walk it.
 * Parameter hull: The hull whose faces are walked.
 * Returns: One segment per unordered pair of adjacent corners.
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
