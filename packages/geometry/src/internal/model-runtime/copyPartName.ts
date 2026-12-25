import type { IAutoMovieModelRepeat } from "@automovie/interface";

import type { modelCourse } from "./modelCourse";

/** Name one copy of a repeated part. */
export function copyPartName(
  spec: IAutoMovieModelRepeat, course: ReturnType<typeof modelCourse>, name: string, index: number,
): string {
  return name +
    (spec.separator ??
    "-") +
    course.suffix(index) +
    (spec.tail ??
    "");
}
