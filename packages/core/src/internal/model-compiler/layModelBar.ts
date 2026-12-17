import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelLaidService } from "./IModelLaidService";
import { createModelBar, type IModelBar } from "./shapes/createModelBar";
import { createModelRod } from "./shapes/createModelRod";

/** A straight bar between two points of the model, as one solid. */
export function layModelBar(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  section: Pick<IAutoMovieModelShapeStrut, "radius" | "section" | "round">,
): IModelLaidService.ILaid {
  const bar: IModelBar = createModelBar(from, to);
  return {
    form: {
      solids: [createModelRod(section, bar.length)],
      drawn: null,
      surface: null,
      run: bar.length,
      nested: null,
    },
    frame: bar.frame,
  };
}
