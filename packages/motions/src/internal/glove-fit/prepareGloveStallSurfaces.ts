import { AutoMovieCoreGeometry } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Bind one stall assignment's connectivity. As in FCL ae86ecde7880
 * BVHModel::endReplaceModel, every changed pose supplies new coordinates
 * for the same vertex order. During insertion planning, each distal probe
 * that clears the cloth requests only its own cap. No state reaches playback.
 */
export function prepareGloveStallSurfaces(
  vertexCount: number,
  indices: readonly number[],
  entrances: ReadonlyMap<AutoMovieHumanoidBone, readonly number[]>,
) {
  const cloth: Topology = AutoMovieCoreGeometry.prepareMeshSeparationQuery(
    vertexCount,
    indices,
  );
  if (!cloth.success) return cloth;
  const bind: NonNullable<Topology["value"]> = cloth.value;
  const topology: Map<AutoMovieHumanoidBone, Topology> = new Map();
  function snapshot(positions: readonly number[], inside: boolean) {
    const surface: Query = bind(positions);
    // The caller can refill the position array before the first cap probe.
    // Its coordinates must still describe the same snapshot as the cloth.
    const resident: readonly number[] | undefined = inside && surface.success
      ? positions.slice()
      : undefined;
    const caps: Map<AutoMovieHumanoidBone, Query> = new Map();
    function entrance(bone: AutoMovieHumanoidBone): Query | undefined {
      if (resident === undefined) return undefined;
      const existing: Query | undefined = caps.get(bone);
      if (existing !== undefined) return existing;
      let prepared: Topology | undefined = topology.get(bone);
      if (prepared === undefined) {
        const cap: readonly number[] | undefined = entrances.get(bone);
        if (cap === undefined) return undefined;
        prepared =
          AutoMovieCoreGeometry.prepareMeshSeparationQuery(vertexCount, cap);
        topology.set(bone, prepared);
      }
      const query: Query = prepared.success
        ? prepared.value(resident)
        : prepared;
      caps.set(bone, query);
      return query;
    }
    return { cloth: surface, entrance, inside };
  }
  return { success: true as const, value: snapshot };
}
type Topology = ReturnType<typeof AutoMovieCoreGeometry.prepareMeshSeparationQuery>;

type Query = ReturnType<typeof AutoMovieCoreGeometry.createMeshSeparationQuery>;
