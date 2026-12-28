import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { compose, identity } from "../rigid-transforms/transform";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";

/**
 * Transform the retained rest-space colliders of one part to where it stands. A part
 * without a collider has none.
 *
 * @param index Its place in the model's drawing order.
 */
export function posedPartSolids(
  record: IModelRecord, index: number, part: IAutoMovieModelPart,
): readonly IAutoMoviePhysicalShape[] {
  const shapes: readonly IAutoMoviePhysicalShape[] = Object.hasOwn(
    record.solids,
    part.id,
  )
    ? record.solids[part.id]!
    : [];
  const rest: IAutoMovieModelPart = record.model.parts[index]!;
  if (part.transform === rest.transform || shapes.length === 0) return shapes;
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
