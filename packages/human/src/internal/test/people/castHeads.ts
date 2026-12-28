import type { IAutoMovieRenderDrawSubject } from "@automovie/render";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { createHumanCommissionedSubject } from "../../../executable/createHumanCommissionedSubject";

/**
 * Compare each cast member with the head cameras.
 *
 * Keep the author's age and finish so the prepared pose can require
 * sportswear even when only the head is in view.
 *
 * @internal
 */
export function subjects(): Readonly<Record<string, IAutoMovieRenderDrawSubject>> {
  const heads: Record<string, IAutoMovieRenderDrawSubject> = {};
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST))
    heads[`${name}@head`] = createHumanCommissionedSubject(name, "head", { shape: name, parameters });
  return heads;
}
