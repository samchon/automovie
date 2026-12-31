import type { IAutoMoviePartUse } from "@automovie/interface";

interface ICourseSegment {
  readonly "\0course:": string;
  readonly first: number | null;
  readonly count: number | null;
}

export function partCourseSegment(
  name: string,
  course: NonNullable<IAutoMoviePartUse["course"]>,
): ICourseSegment {
  // Expressions resolve in Geometry. Only literal bounds can rule out a prefix here.
  return {
    "\0course:": name,
    first: course.first === undefined ? null : typeof course.first === "number" ? course.first : 0,
    count: typeof course.count === "number" ? course.count : null,
  };
}
