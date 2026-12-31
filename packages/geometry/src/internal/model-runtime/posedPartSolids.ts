import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { compose, identity } from "../rigid-transforms/transform";
import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { invertFrame } from "./invertFrame";

/**
 * Transform the colliders of one part, in the shape that the pose gives them, to where it
 * stands. A part without a collider has none.
 *
 * @param index Its place in the model's drawing order.
 * @param issues Hears what a changed shape misses. Without it the first miss throws.
 */
export function posedPartSolids(
  record: IModelRecord, posed: IModelPose, index: number, issues?: ModelIssues,
): readonly IAutoMoviePhysicalShape[] {
  const shapes: readonly IAutoMoviePhysicalShape[] = posed.solids(index, issues);
  if (shapes.length === 0) return shapes;
  const part: IAutoMovieModelPart = posed.part ? posed.part(index) : posed.parts[index]!;
  const rest: IAutoMovieModelPart = record.model.parts[index]!;
  if (part.transform === rest.transform) return shapes;
  const delta = compose(
    part.transform ?? identity(),
    invertFrame(rest.transform ?? identity()),
  );
  const move = prepareCompose({
    position: delta.translation,
    rotation: delta.rotation,
  });
  return shapes.map((shape) => ({
    ...shape,
    transform: move(shape.transform),
  }));
}
