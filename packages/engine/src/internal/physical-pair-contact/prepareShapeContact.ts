import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IShapeContact } from "./IShapeContact";
import { prepareContactShape } from "./prepareContactShape";

export function prepareShapeContact(
  source: IAutoMoviePhysicalShape,
): IShapeContact {
  return prepareContactShape(source, false);
}
