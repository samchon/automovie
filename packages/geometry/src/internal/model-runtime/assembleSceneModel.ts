import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { modelForms } from "../model-form/modelForms";
import type { IModelRecord } from "./IModelRecord";
import { assembleModel } from "./assembleModel";
import { assembledModelInput } from "./assembledModelInput";
import { modelResult } from "./modelResult";

/**
 * Assemble a generic generated model directly through the shared `assembleModel`
 * kernel without requiring a compiler session.
 */
export function assembleSceneModel(
  input: IAutoMovieCompilerModelProvider.IAssembly,
): IAutoMovieResult<
  IAutoMovieModel,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModel | null
> {
  // Direct geometry bypasses form building. A supplied mesh can be shared by
  // differently placed parts, each of which owns its own diagnostic path.
  let meshes: Map<IAutoMovieMesh, ReturnType<typeof modelForms>> | undefined;
  const record: IAutoMovieResult<
    IModelRecord,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IModelRecord | null
  > = modelResult("model.assembly", (issues): IModelRecord =>
    assembleModel(
      assembledModelInput(input),
      (shape, physical, index) => {
        const mesh = shape.type === "mesh" && !physical && input.parts.length > 1
          ? shape.mesh : undefined;
        let result = mesh && meshes?.get(mesh);
        if (!result) {
          result = modelForms({ shape, physical, moments: false });
          if (mesh) (meshes ??= new Map()).set(mesh, result);
        }
        return issues.take(result, ["parts", index, "shape"]);
      },
      issues,
    ),
  );
  const scene: IAutoMovieModel | null =
    record.value !== null && record.value.scene.parts.length > 0
      ? record.value.scene
      : null;
  const warnings = record.warnings && { warnings: record.warnings };
  if (record.success && scene !== null)
    return { success: true, value: scene, ...warnings };
  const errors = record.success
    ? [
        familyFinding(
          "model.assembly",
          "range",
          ["parts"],
          null,
          "A model needs at least one part.",
          "Supply at least one readable part.",
        ),
      ]
    : record.errors;
  return { success: false, value: scene, errors, ...warnings };
}
