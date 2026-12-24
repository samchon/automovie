import type { IAutoMovieEnvironmentAnchor } from "@automovie/interface";

import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

/** The joints of a placed thing, each where the thing stands as declared. */
export function placedJoints(
  qualify: IEnvironmentBuilder["qualify"], thing: IAutoMovieEnvironmentAnchor["path"], model: IEnvironmentInput.IModel,
): readonly IEnvironmentState.IJoint[] {
  const driven: ReadonlySet<string> = new Set(
    model.publication.model.affordances.flatMap(({ id, follows }) => (follows ? [id] : [])),
  );
  return model.joints.map(({ id, axes }) => ({
    id: qualify([...thing, id]),
    thing,
    joint: id,
    axes,
    rest: model.state?.[id] ?? axes.map(() => 0),
    driven: driven.has(id),
  }));
}
