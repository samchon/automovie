import type { IAutoMovieIntersectsPerspectiveFrustumBox } from "@automovie/interface";

import { deliveryCropNdc } from "./deliveryCropNdc";
import { projectFrustumBox } from "./projectFrustumBox";

export function intersectsPerspectiveFrustumBox(
  props: IAutoMovieIntersectsPerspectiveFrustumBox.IProps,
): boolean {
  return projectFrustumBox(props, deliveryCropNdc(props.crop));
}
