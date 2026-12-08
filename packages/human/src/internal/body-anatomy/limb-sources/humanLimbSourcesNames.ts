import type { AutoMovieHumanSide } from "@automovie/interface";

import { humanArmSourcesNames } from "../../arm/arm-sources/humanArmSourcesNames";
import { humanFootToeSourcesNames } from "../../digit/foot-toe-sources/humanFootToeSourcesNames";

/** Enumerate authored source names without preparing a rest pose, curve, constraint or tree. */
export function humanLimbSourcesNames(): string[] {
  return (["left", "right"] as const).flatMap(
    (side: AutoMovieHumanSide): string[] => [
      "leg." + side,
      "arm." + side,
      "foot." + side,
      ...humanArmSourcesNames(side),
      ...humanFootToeSourcesNames(side),
    ],
  );
}
