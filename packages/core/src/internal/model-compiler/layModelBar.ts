import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelLaidService } from "./IModelLaidService";
import { createModelBar, type IModelBar } from "./shapes/createModelBar";
import { createModelPrimitive } from "./shapes/createModelPrimitive";

/** A round bar between two points of the model, as one solid. */
export function layModelBar(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  section: Pick<IAutoMovieModelShapeStrut, "radius" | "round">,
): IModelLaidService.ILaid {
  const bar: IModelBar = createModelBar(from, to);
  return {
    form: {
      solids: [
        createModelPrimitive({
          type: section.round === true ? "capsule" : "cylinder",
          radius: section.radius,
          height: bar.length,
        }),
      ],
      drawn: null,
      surface: null,
      nested: null,
    },
    frame: bar.frame,
  };
}
