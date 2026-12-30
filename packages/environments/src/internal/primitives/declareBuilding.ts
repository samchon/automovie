import type { IAutoMovieEnvironmentBuilding } from "@automovie/interface";

import type { AutoMovieEnvironmentBuilding } from "../../primitives/AutoMovieEnvironmentBuilding";
import { shareModels } from "./shareModels";

export function declareBuilding(
  props: AutoMovieEnvironmentBuilding.IProps,
): IAutoMovieEnvironmentBuilding {
  const share = shareModels();
  return {
    ...props,
    type: "building",
    levels: props.levels.map((level) => {
      if (!level.openings?.length) return level;
      return {
        ...level,
        openings: level.openings.map((opening) => {
          const { fill } = opening;
          // The registry leaves a missing model on its original fill.
          if (fill.type !== "model") return opening;
          const model = share(fill.model);
          return model === fill.model ? opening : { ...opening, fill: { ...fill, model } };
        }),
      };
    }),
  };
}
