import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { Affordance } from "../createScenicContainer";

import type { ShapeWriter } from "./ShapeWriter";

/**
 * An upward rectangle in the model's X and Z axes, supported at the specified
 * height.
 */
export function surface<Id extends Affordance>(
  builder: Pick<ShapeWriter<Id>, "affordance">,
  id: Id,
  y: number,
  width: number,
  depth: number,
): void {
  builder.affordance({
    id,
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, y, 0),
    ),
    extent: [
      AutoMovieEngineVector3.create(-width / 2, 0, -depth / 2),
      AutoMovieEngineVector3.create(width / 2, 0, -depth / 2),
      AutoMovieEngineVector3.create(width / 2, 0, depth / 2),
      AutoMovieEngineVector3.create(-width / 2, 0, depth / 2),
    ],
  });
}
