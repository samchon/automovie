import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";

/**
 * Compare adult cast members using the head cameras, which end at the neck.
 * Minors are strictly excluded from visual capture; minor checks remain numeric
 * and geometric only. Each adult keeps the declared appearance, including an
 * unfinished surface.
 *
 * @internal
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const heads: Record<string, IAutoMovieRenderDrawSubject> = {};
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST))
    if ((parameters.body.ageYears ?? 0) >= HUMAN_CAPTURE_ADULT_AGE)
      heads[`${name}@head`] = createHumanCommissionedSubject(name, "head", { shape: name, parameters });
  return heads;
}
