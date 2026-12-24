import type { IAutoMovieStagingValue } from "@automovie/interface";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";

/** A thing with joints that differ from its rest at the begin. */
export function starting({ body, ...thing }: IPlacedModel, values: readonly IAutoMovieStagingValue[]): IPlacedModel {
  return { ...thing, body: { ...body, start: { ...body.start!, values } } };
}
