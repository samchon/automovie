import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryActorReader,
  IAutoMovieGeometrySelector,
  IAutoMovieWorldDesign,
} from "@automovie/interface";

import type { ISelectorPlan } from "./ISelectorPlan";
import type { IShotObjects } from "./IShotObjects";
import { findCompiledActor } from "./findCompiledActor";
import { nodeTransformKeys } from "./nodeTransformKeys";
import { prepareActorSelector } from "./prepareActorSelector";
import { prepareActorSpatial } from "./prepareActorSpatial";
import { prepareShotObjects } from "./prepareShotObjects";

/**
 * Resolve a point, landmark or actor selector and name the node channels it
 * reads; a missing landmark or actor throws here.
 */
export function planSelector(
  selector: IAutoMovieGeometrySelector,
  world: Pick<IAutoMovieWorldDesign, "landmarks"> | null,
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  shot: string | undefined,
  objectsOf: (compiled: IAutoMovieCompiledShotSource) => IShotObjects = prepareShotObjects,
): ISelectorPlan {
  if (selector.kind === "point")
    return { keys: [], bind: () => () => selector.position };
  if (selector.kind === "landmark") {
    const landmark: IAutoMovieWorldDesign["landmarks"][number] | undefined =
      world?.landmarks.find(
        (item: IAutoMovieWorldDesign["landmarks"][number]): boolean =>
          item.id === selector.landmark,
      );
    if (landmark === undefined)
      throw new Error(
        `Landmark "${selector.landmark}" does not exist. Inspect current world landmarks.`,
      );
    return { keys: [], bind: () => () => landmark.position };
  }
  const actor: IAutoMovieGeometryActorReader.ICompiledActor = findCompiledActor(
    shots,
    selector.actor,
    shot,
  );
  return {
    objects: objectsOf(actor.compiled),
    keys: nodeTransformKeys(actor.node.id),
    bind: (slots) => {
      const read = prepareActorSpatial(actor, slots).sample;
      const point = prepareActorSelector(selector, actor);
      return (t, row) => point(read(t, row));
    },
  };
}
