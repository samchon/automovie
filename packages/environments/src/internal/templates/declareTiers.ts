import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentTiers } from "../../templates/tiers/AutoMovieEnvironmentTiers";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { childFields } from "./childFields";

export function declareTiers(
  props: AutoMovieEnvironmentTiers.IProps,
): IAutoMoviePartSpace {
  const { keys, byKey } = props.cells;
  const space: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
    id: props.id,
    places: [props.stage],
    children: [{
      ...childFields(props.cells),
      repeat: {
        keys, byKey,
        relation: { type: "chain", step: { xyz: [0, props.rise, props.run], xyzw: [0, 0, 0, 1] } },
      },
    }],
  });
  return { ...space, sights: props.sights };
}
