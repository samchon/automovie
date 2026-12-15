import { AutoMovieCoreGeometry } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

type Topology = ReturnType<typeof AutoMovieCoreGeometry.prepareMeshSeparationQuery>;
type Query = ReturnType<typeof AutoMovieCoreGeometry.createMeshSeparationQuery>;

/**
 * Bind one stall assignment's connectivity. As in FCL ae86ecde7880
 * BVHModel::endReplaceModel, every changed pose supplies new coordinates
 * for the same vertex order. Bind cap indices here and defer their resident
 * meshes until the hand has crossed the entrance plane.
 */
export function prepareGloveStallSurfaces(
  vertexCount: number,
  indices: readonly number[],
  entrances: ReadonlyMap<AutoMovieHumanoidBone, readonly number[]>,
) {
  const cloth: Topology = AutoMovieCoreGeometry.prepareMeshSeparationQuery(vertexCount, indices);
  if (!cloth.success) return cloth;
  const bind: NonNullable<Topology["value"]> = cloth.value;
  const topology: Map<AutoMovieHumanoidBone, Topology> = new Map();
  for (const [bone, cap] of entrances)
    topology.set(bone, AutoMovieCoreGeometry.prepareMeshSeparationQuery(vertexCount, cap));
  function snapshot(positions: readonly number[], inside: boolean) {
    const surface: Query = bind(positions);
    const caps: Map<AutoMovieHumanoidBone, Query> = new Map();
    if (inside && surface.success)
      for (const [bone, prepared] of topology)
        caps.set(bone, prepared.success ? prepared.value(positions) : prepared);
    function entrance(bone: AutoMovieHumanoidBone): Query | undefined {
      return caps.get(bone);
    }
    return { cloth: surface, entrance, inside };
  }
  return { success: true as const, value: snapshot };
}
