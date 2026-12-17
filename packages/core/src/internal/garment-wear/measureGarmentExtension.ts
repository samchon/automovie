import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import { visitGarmentStrain } from "./visitGarmentStrain";

/** Largest extension per flat metre in any direction, or infinity for a collapsed face. */
export function measureGarmentExtension(
  topology: IAutoMovieGarmentTopology,
  pattern: IAutoMovieGarmentPattern,
  pose: ArrayLike<number>,
): number {
  let extension: number = 0;
  const resolved: boolean = visitGarmentStrain(topology, pattern, pose, (_, ratio) => {
    extension = Math.max(extension, ratio - 1);
  });
  return resolved ? extension : Infinity;
}
