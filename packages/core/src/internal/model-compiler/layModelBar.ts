import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelLaidService } from "./IModelLaidService";
import { createModelBar, type IModelBar } from "./shapes/createModelBar";
import { createModelRod, type IModelRod } from "./shapes/createModelRod";

/** A straight bar between two points of the model, as one solid. */
export function layModelBar(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  section: IModelRod,
): IModelLaidService.ILaid {
  const bar: IModelBar = createModelBar(from, to);
  return {
    form: {
      solids: [createModelRod(section, bar.length)],
      drawn: null,
      surface: null,
      run: bar.length,
      ...(section.radius === undefined ? {} : { radius: section.radius }),
      nested: null,
    },
    frame: bar.frame,
  };
}
