import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { environmentCaptureSubjects } from "./internal/environmentCaptureSubjects";

/** Place subjects for capture and inspection, with findings from compilation and display. */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  return environmentCaptureSubjects();
}
