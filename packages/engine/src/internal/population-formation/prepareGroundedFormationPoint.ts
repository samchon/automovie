import type {
  IAutoMovieFormationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import type { ILocalFormationPoint } from "./ILocalFormationPoint";
import { prepareWorldFormationPoint } from "./prepareWorldFormationPoint";

export function prepareGroundedFormationPoint(
  formation: IAutoMovieFormationPlacement,
): (point: ILocalFormationPoint) => IAutoMovieVector3 {
  const ground = formation.ground;
  const height = ground === undefined || ground.length === 0
    ? undefined
    : prepareReadGroundHeight(ground);
  const datum = height?.(formation.anchor) ?? null;
  return prepareWorldFormationPoint(formation, (point): number => {
    if (datum === null) return 0;
    const here = height!(point);
    return here === null ? 0 : here - datum;
  });
}
