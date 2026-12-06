import type { IAutoMoviePlacedContact } from "@automovie/interface";

import { measureGrip } from "./measureGrip";
import { measureSupport } from "./measureSupport";

/**
 * Measure a support or grip at one film instant, or report an absent sample
 * as unsupported.
 */
export function measurePlacedContact(
  props: IAutoMoviePlacedContact.IProps,
): IAutoMoviePlacedContact.IResult {
  if (props.sample === undefined) return { success: false, type: "unsupported" };
  return props.kind === "support"
    ? measureSupport(props, props.sample)
    : measureGrip(props, props.sample);
}
