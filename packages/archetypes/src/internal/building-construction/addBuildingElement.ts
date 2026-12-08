import type {
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { BUILDING_ROOT } from "./BUILDING_ROOT";
import type { IBuildingAssembly } from "./IBuildingAssembly";

/**
 * Add a scoped geometry model and place it as one owned building element.
 */
export function addBuildingElement(
  assembly: IBuildingAssembly,
  id: string,
  kind: string,
  space: string | null,
  transform: IAutoMovieTransform,
  model: IAutoMovieModel,
): void {
  assembly.environment.models.push(model);
  assembly.environment.elements.push({
    id,
    kind,
    space,
    transform,
    model: model.id,
    parent: BUILDING_ROOT,
  });
}
