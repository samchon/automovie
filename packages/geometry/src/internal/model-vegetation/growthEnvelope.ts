import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieModelShapePattern,
  IAutoMovieResult,
} from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import type { IModelForm } from "../model-form/IModelForm";
import { formsMesh } from "../model-form/formsMesh";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";
import { prepareGrowthEnvelope } from "./prepareGrowthEnvelope";

/**
 * The form a growth is trimmed to, from its built shape. A shape that cannot be built is
 * told, and the growth then stays untrimmed.
 */
export function growthEnvelope(
  { at }: IAutoMovieModelShapePattern.IWithin,
  built: IAutoMovieResult<
    readonly IModelForm[],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    readonly IModelForm[] | null
  >,
  tell: (field: string, reason: string) => void,
): IGrowthEnvelope | undefined {
  if (!built.success)
    tell("within", built.errors.map(({ reason }): string => reason).join(" / "));
  return built.value
    ? prepareGrowthEnvelope(
        transformMesh(formsMesh(built.value), {
          translation: { x: 0, y: 0, z: 0, ...at },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        }),
      )
    : undefined;
}
