import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieModel,
} from "@automovie/interface";

import { elementOf } from "../drawing-design/elementOf";
import { modelOf } from "../drawing-design/modelOf";

/*
 * Each space's agreed finish, or `null` where its boundaries disagree.
 */
export function spaceFinishes(
  environment: IAutoMovieBuiltEnvironment,
  design: IAutoMovieDrawingDesignIndex,
): Map<string, string | null> {
  const materials: Map<string, Set<string>> = new Map();
  for (const boundary of environment.boundaries)
    for (const id of boundary.elements) {
      const element: IAutoMovieBuiltElement = elementOf(design, id)!;
      const model: IAutoMovieModel | undefined =
        element.model === null ? undefined : modelOf(design, element.model);
      if (model === undefined) continue;
      for (const part of model.parts) {
        if (part.material === null) continue;
        for (const space of boundary.spaces) {
          let set: Set<string> | undefined = materials.get(space);
          if (set === undefined) {
            set = new Set();
            materials.set(space, set);
          }
          set.add(part.material);
        }
      }
    }
  const finishes: Map<string, string | null> = new Map();
  for (const [space, set] of materials)
    finishes.set(space, set.size === 1 ? [...set][0]! : null);
  return finishes;
}
