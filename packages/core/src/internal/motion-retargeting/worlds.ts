import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { AutoMovieCoreRigidTransform as R } from "../../math/algebra/AutoMovieCoreRigidTransform";

export function worlds(local: readonly Frame[], parents: number[]): Frame[] {
  const result: Frame[] = [];
  for (const [i, frame] of local.entries())
    result.push(
      parents[i]! < 0 ? frame : R.prepareCompose(result[parents[i]!]!)(frame),
    );
  return result;
}
