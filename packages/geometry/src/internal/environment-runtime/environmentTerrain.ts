import type { IAutoMovieEnvironmentTerrain, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { terrainPatches } from "./terrainPatches";
import { terrainPlantings } from "./terrainPlantings";

/** Lay a ground with its paths and waters, and set its plants on it. */
export function environmentTerrain(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentTerrain, frame: IAutoMovieRigidTransform,
): () => void {
  const { state, qualify } = builder;
  const owner: string = qualify([id]);
  const terrain = terrainPatches(owner, id, body, frame, builder.seed, builder);
  builder.landings.set(owner, owner);
  for (const item of terrain.anchors) {
    builder.landings.set(qualify(item.path), owner);
    builder.publish(item.path, item.frame);
  }
  return () => {
    terrain.emit();
    if (body.plantings?.length) terrainPlantings(builder, id, terrain.frame, terrain.parcel, body.plantings,
      terrain.drawing, terrain.exclusions, terrain.ground);
    builder.space(owner, [id], terrain.patches);
    builder.record({
      id: owner,
      entryId: id,
      frame: terrain.frame,
      path: [id],
      iterations: [],
      model: null,
      formKey: builder.digest(terrain.drawing),
      bounds: state.collisions.find((shape) => shape.entryId === owner && shape.partId === null)?.bounds ?? null,
      anchored: true,
      anchoredParts: [],
    });
  };
}
