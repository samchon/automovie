import type {
  IAutoMovieAnalysisSolid,
  IAutoMovieRayObstruction,
} from "@automovie/interface";

import { solidBlocksRay } from "./solidBlocksRay";

export function isRayObstructed(
  props: IAutoMovieRayObstruction.IProps,
): boolean {
  return props.solids.some((solid: IAutoMovieAnalysisSolid): boolean =>
    solidBlocksRay({
      origin: props.origin,
      direction: props.direction,
      planes: solid.planes,
      maxDistance: props.maxDistance,
    }),
  );
}
