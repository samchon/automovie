import type { IAutoMovieModelRepeat } from "@automovie/interface";

import type { modelCourse } from "./modelCourse";

/** Name one copy of a repeated joint or site. */
export function copyContactName(
  spec: IAutoMovieModelRepeat, course: ReturnType<typeof modelCourse>, name: string, index: number,
): string {
  return name + course.suffix(index) + (spec.contactTail ?? "");
}
