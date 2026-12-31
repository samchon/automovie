import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentMaterial } from "./environmentMaterial";

/** Paint a generated drawing. With `inherited`, only the materials that take the building's finish. */
export function recolorDrawing(
  draw: IEnvironmentState["drawings"][number],
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>,
  inherited: Pick<ReadonlySet<string>, "has"> | undefined,
): IEnvironmentState["drawings"][number] {
  return {
    ...draw,
    model: {
      ...draw.model,
      materials: draw.model.materials.map((mat) =>
        !inherited || inherited.has(mat.id) ? environmentMaterial(mat.id, finish) : mat),
    },
  };
}
