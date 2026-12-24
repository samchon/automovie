import type { IAutoMovieStagingValue } from "@automovie/interface";

import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";

/** The same thing with joints that do not begin at rest. */
export function withJoints({ body, ...placed }: IPlacedModel, values: readonly IAutoMovieStagingValue[]): IPlacedModel {
  return { ...placed, body: { ...body, start: { ...body.start!, values } } };
}
