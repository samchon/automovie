import type { IAutoMovieResolvedPose } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

/** Write the root of a body as the simulation of loose things takes a free body. */
export function stateOfRoot(
  { body, root, velocity }: IAutoMovieResolvedPose.IBody,
): AutoMoviePhysicsLooseSimulation.IState {
  const { position, rotation } = root;
  const [linear, angular] = [velocity?.linear, velocity?.angular];
  return {
    part: { body, link: null, loose: null },
    places: Float64Array.of(
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ),
    speeds: Float64Array.of(
      linear?.x ?? 0,
      linear?.y ?? 0,
      linear?.z ?? 0,
      angular?.x ?? 0,
      angular?.y ?? 0,
      angular?.z ?? 0,
    ),
    rest: null,
    memory: new Float64Array(0),
  };
}
