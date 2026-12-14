import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { CreateScenicContainerAffordance } from "./CreateScenicContainerAffordance";
import type { ScenicContainerConstructionShapeWriter } from "./ScenicContainerConstructionShapeWriter";

/**
 * An upward rectangle in the model's X and Z axes, supported at the specified
 * height.
 */
export function surfaceScenicContainerConstruction<Id extends CreateScenicContainerAffordance>(
  builder: Pick<ScenicContainerConstructionShapeWriter<Id>, "affordance">,
  id: Id,
  y: number,
  width: number,
  depth: number,
): void {
  builder.affordance({
    id,
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, y, 0),
    ),
    extent: [
      AutoMovieCoreVector3.create(-width / 2, 0, -depth / 2),
      AutoMovieCoreVector3.create(width / 2, 0, -depth / 2),
      AutoMovieCoreVector3.create(width / 2, 0, depth / 2),
      AutoMovieCoreVector3.create(-width / 2, 0, depth / 2),
    ],
  });
}
