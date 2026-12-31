import type {
  IAutoMovieRigEnd,
  IAutoMovieRigJoint,
  IAutoMovieRigRelationApart,
  IAutoMovieRigSite,
} from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";
import { figureEnds } from "./figureEnds";
import { figureRelations } from "./figureRelations";
import { restFrames } from "./restFrames";

/** Place the links once for both the end targets and the allowed overlaps. */
export function figureRest(
  figure: Pick<IHumanFigure, "solids">,
  joints: readonly IAutoMovieRigJoint[],
  sites: readonly IAutoMovieRigSite[],
): IRest {
  const frames: ReturnType<typeof restFrames> = restFrames(joints);
  return {
    ends: figureEnds(frames, sites),
    relations: figureRelations(figure, frames),
  };
}

interface IRest {
  readonly ends: readonly IAutoMovieRigEnd[];
  readonly relations: readonly IAutoMovieRigRelationApart[];
}
