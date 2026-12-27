import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";

/** Where a part lies at rest in the model: at its centre of mass, else at its own origin, or `null` without either. */
export function partPlace(
  { features, moments }: Pick<IModelSource, "features" | "moments">,
  part: string,
): IAutoMovieVector3 | null {
  return Object.hasOwn(moments, part)
    ? moments[part]!.centerOfMass
    : (features.find(({ partId }) => partId === part)?.frame.translation ?? null);
}
