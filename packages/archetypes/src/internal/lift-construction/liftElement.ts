import type {
  IAutoMovieBuiltElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Name one visible or grouping element in its parent's rigid frame.
 */
export function liftElement(
  id: string,
  kind: string,
  parent: string,
  space: string,
  position: IAutoMovieVector3,
  model: string | null,
): IAutoMovieBuiltElement {
  return {
    id,
    kind,
    parent,
    space,
    model,
    transform: AutoMovieArchetypeFrame.upright(position),
  };
}
