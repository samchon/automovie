import type { IAutoMovieModelShapeStrut } from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelMember } from "./IModelMember";
import { layModelBar } from "./layModelBar";
import { placeModelAnchor } from "./placeModelAnchor";

/** Builds a `strut`. */
export const MODEL_STRUT_SERVICE: IModelLaidService<IAutoMovieModelShapeStrut> =
  {
    reads: (shape: IAutoMovieModelShapeStrut): IModelLaidService.IReads => ({
      anchors: [shape.from, shape.to],
    }),
    lay: (
      context: IModelContext,
      _: IModelMember,
      shape: IAutoMovieModelShapeStrut,
    ): IModelLaidService.ILaid =>
      layModelBar(
        placeModelAnchor(context, shape.from).position,
        placeModelAnchor(context, shape.to).position,
        shape,
      ),
  };
