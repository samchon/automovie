import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationMemberExtent,
  IAutoMovieModel,
} from "@automovie/interface";

import { AutoMovieCoreDefaultSubjectHeight } from "../../film/composition/AutoMovieCoreDefaultSubjectHeight";
import { AutoMovieCoreMinMeasuredSubjectHeight } from "../../film/composition/AutoMovieCoreMinMeasuredSubjectHeight";
import { modelRestExtentY } from "../model-rest-geometry/modelRestExtentY";
import { productionRuntimeModelId } from "../production-model/productionRuntimeModelId";
import type { IInterval } from "./IInterval";

export function formationMemberExtent(
  formation: Pick<IAutoMovieCompiledFormation, "model">,
  models: readonly IAutoMovieModel[] | undefined,
): IAutoMovieFormationMemberExtent.IResult {
  const id: string = productionRuntimeModelId(formation.model);
  const model: IAutoMovieModel | undefined = (models ?? []).find(
    (candidate: IAutoMovieModel): boolean => candidate.id === id,
  );
  const extent: IInterval | null =
    model === undefined ? null : modelRestExtentY(model);
  return extent === null ||
    extent.max - extent.min < AutoMovieCoreMinMeasuredSubjectHeight
    ? { min: 0, max: AutoMovieCoreDefaultSubjectHeight }
    : extent;
}
