import type { IAutoMovieModelShapeStrut } from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import type { IModelLaidService } from "../IModelLaidService";
import type { IModelBend } from "./IModelBend";
import { linkModelBend } from "./linkModelBend";

/**
 * A laid bar with its one solid replaced by the links it bends on, or the same
 * bar when the part does not bend.
 */
export function bendModelBar(
  context: IModelContext,
  part: string,
  bar: IAutoMovieModelShapeStrut,
  laid: IModelLaidService.ILaid,
): IModelLaidService.ILaid {
  const bend: IModelBend | undefined = context.bends.get(part);
  if (bend === undefined) return laid;
  return {
    ...laid,
    form: { ...laid.form, solids: linkModelBend(bar, laid.form.run!, bend) },
  };
}
