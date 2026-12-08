import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryActorReader,
} from "@automovie/interface";

import { findCompiledActor } from "./findCompiledActor";
import { prepareActorSpatialReader } from "./prepareActorSpatialReader";

/** Bind a summary of an actor's root and pose at shot-local seconds. */
export function prepareActorPose(
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  actor: string,
  shotId: string | undefined,
): (t: number) => Record<string, number | string | boolean> {
  const found: IAutoMovieGeometryActorReader.ICompiledActor = findCompiledActor(
    shots,
    actor,
    shotId,
  );
  const reading = prepareActorSpatialReader(found);
  return (t: number): Record<string, number | string | boolean> => {
    const spatial: IAutoMovieGeometryActorReader.ISpatialSample =
      reading.sample(t);
    return {
      shot: found.compiled.shot.id,
      actor,
      held: reading.held,
      rootX: spatial.position.x,
      rootY: spatial.position.y,
      rootZ: spatial.position.z,
      jointCount: spatial.pose.joints.length,
    };
  };
}
