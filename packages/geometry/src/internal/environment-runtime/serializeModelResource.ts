import type { IEnvironmentInput } from "./IEnvironmentInput";
import { sortedRows } from "./sortedRows";

/** What a layout reads of one model. With `complete` it also names the look. */
export function serializeModelResource(model: IEnvironmentInput.IModel, complete: boolean): unknown {
  const poses = model.poses
    ? sortedRows(model.poses).map(([key, pose]) => [key, serializeModelResource(pose, complete)])
    : null;
  return {
    // Publication content already identifies the scene and collision solids.
    // Labels and occurrence-dependent controls and poses remain independent.
    // A look moves no solid, so it has a key of its own unless a reader needs it here.
    publication: complete ? model.publication.key : model.structure?.() ?? model.publication.key,
    id: model.publication.model.id,
    name: model.publication.model.name,
    fixed: model.fixed,
    joints: model.joints,
    laws: model.laws,
    controls: model.controls ?? null,
    state: model.state ?? null,
    poses,
  };
}
