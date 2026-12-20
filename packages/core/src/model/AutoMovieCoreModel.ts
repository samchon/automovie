import {
  type IAutoMovieGait,
  type IAutoMovieModel,
  type IAutoMovieModelPart,
  type IAutoMovieModelPartPoints,
} from "@automovie/interface";

import { AutoMovieGeometryProductionModelOperations as SharedProductionModel } from "@automovie/geometry";
const modelGaits = SharedProductionModel.modelGaits;
const modelPartMatrices = SharedProductionModel.modelPartMatrices;
import { modelPartPoints } from "../internal/model-parts/modelPartPoints";

/** Reads the motion repertoire and rest-frame geometry of an admitted model. */
export namespace AutoMovieCoreModel {
  /**
   * The gaits one runtime model can perform, in declaration order.
   *
   * The first profile declaring any gaits owns the repertoire, so the viewer's
   * bake and the formation-motion validator agree. Returns that profile's own
   * array, which callers must not mutate, or an empty array.
   *
   * @param model Runtime model whose profiles are read.
   * @returns The first non-empty profile gait list, or an empty array.
   */
  export function gaits(
    model: Pick<IAutoMovieModel, "profiles">,
  ): readonly IAutoMovieGait[] {
    return modelGaits(model);
  }

  /**
   * Column-major matrix carrying each part into the model frame.
   *
   * The part's own transform applies first, then the world rest placement of a
   * bone the rest pose resolves. `null` marks a part with neither, so its
   * coordinates stay bit-exact. The rest pose is resolved at most once, and
   * only when a part is attached.
   *
   * @param model Model whose parts are placed.
   * @returns One entry per part object of `model.parts`, in part order.
   */
  export function partMatrices(
    model: IAutoMovieModel,
  ): Map<IAutoMovieModelPart, number[] | null> {
    return modelPartMatrices(model);
  }

  /**
   * Every vertex of every part of one model, placed in the model frame.
   *
   * Primitive parts are tessellated by the engine kernel. Each vertex takes the
   * part's own transform, then the world rest placement of its resolved bone. A
   * trailing partial triple is ignored. `parts` is keyed by the part objects in
   * part order, and `all` concatenates them.
   *
   * @param model Model whose parts are placed.
   * @returns Each part's model-frame points, and all of them together.
   */
  export function partPoints(
    model: IAutoMovieModel,
  ): IAutoMovieModelPartPoints.IResult {
    return modelPartPoints(model);
  }
}
