import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentTiers } from "../../templates/tiers/AutoMovieEnvironmentTiers";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareTiers(
  props: AutoMovieEnvironmentTiers.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey, ...child } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [props.stage],
    children: [{
      ...child,
      repeat: {
        keys, byKey,
        relation: { type: "chain", step: { xyz: [0, props.rise, props.run], xyzw: [0, 0, 0, 1] } },
      },
    }],
  });
  return { ...space, sights: props.sights };
}
