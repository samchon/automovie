import type {
  IAutoMovieModelPoseSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { identity } from "../rigid-transforms/transform/identity";
import type { IEnvironmentInput } from "./IEnvironmentInput";

export function environmentPose(
  model: IEnvironmentInput.IModel,
  pose: IAutoMovieModelPoseSample,
): IEnvironmentInput.IModel {
  const solids = { ...model.solids };
  for (const [i, part] of pose.parts.entries()) {
    const shapes = Object.hasOwn(solids, part.id) ? solids[part.id] : undefined;
    if (!shapes?.length) continue;
    const rest = model.scene.parts[i]!.transform ?? identity();
    const placed = part.transform ?? identity();
    const delta: IAutoMovieRigidTransform = prepareCompose({ position: placed.translation, rotation: placed.rotation })(
      inverse({ position: rest.translation, rotation: rest.rotation }),
    );
    const move = prepareCompose(delta);
    solids[part.id] =
      shapes.map((shape) => ({ ...shape, transform: move(shape.transform) }));
  }
  return {
    ...model,
    solids,
    state: pose.state,
    scene: {
      ...model.scene,
      parts: [...pose.parts],
      affordances: [...pose.affordances],
    },
  };
}
