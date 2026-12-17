import type {
  IAutoMovieEnvironmentObject,
  IAutoMoviePropSpec,
} from "@automovie/interface";

import { furnishingSource } from "./declareFurnishing";

/**
 * Make a placeable environment prop from a model and its declared affordances.
 *
 * The model's joints and sites are the prop's anchors under their own ids, such
 * as a table's `stack` site. Use `placement` to declare any support or
 * containment relation that needs validation. An imported appearance keeps the
 * model's own proxy geometry and contacts.
 *
 * @param props The model and any existing prop claims, articulation or asset
 *   reference.
 * @returns The object the environment places.
 */
export function createEnvironmentProp(
  props: Readonly<
    Pick<IAutoMoviePropSpec, "model" | "placement" | "modelRef"> &
      Partial<Pick<IAutoMoviePropSpec, "articulation">>
  >,
): IAutoMovieEnvironmentObject {
  return {
    type: "object",
    model: furnishingSource(props.model),
    prop: {
      articulation: props.articulation ?? null,
      ...(props.placement === undefined ? {} : { placement: props.placement }),
      ...(props.modelRef === undefined ? {} : { modelRef: props.modelRef }),
    },
  };
}
