import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelMember } from "./IModelMember";
import { bendModelBar } from "./bends/bendModelBar";
import { layModelBar } from "./layModelBar";
import { placeModelAnchor } from "./placeModelAnchor";
import { rimModelBar } from "./shapes/rimModelBar";

/** Builds a `strut`. */
export const MODEL_STRUT_SERVICE: IModelLaidService<IAutoMovieModelShapeStrut> =
  {
    reads: (shape: IAutoMovieModelShapeStrut): IModelLaidService.IReads => ({
      anchors: [shape.from, shape.to],
    }),
    lay: (
      context: IModelContext,
      member: IModelMember,
      shape: IAutoMovieModelShapeStrut,
    ): IModelLaidService.ILaid => {
      const from: IAutoMovieVector3 = placeModelAnchor(
        context,
        shape.from,
      ).position;
      const to: IAutoMovieVector3 = placeModelAnchor(context, shape.to).position;
      return bendModelBar(
        context,
        member.id,
        shape,
        layModelBar(
          shape.rim === "from" ? rimModelBar(to, from, shape) : from,
          shape.rim === "to" ? rimModelBar(from, to, shape) : to,
          shape,
        ),
      );
    },
  };
