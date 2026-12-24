import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IDeliveryDocument } from "./IDeliveryDocument";
import type { IGltfAsset } from "./IGltfAsset";
import { resources } from "./resources";
import { writeGltfStreams } from "./writeGltfStreams";

/** Capture the destination graph and its static streams before adding animation. */
export function staticResources(
  asset: IGltfAsset,
  document: IDeliveryDocument,
): Resource[] {
  const bytes: Uint8Array = new Uint8Array(asset.buffer.length);
  writeGltfStreams(bytes, asset.buffer.streams);
  return resources(
    document,
    {
      scenes: [{ nodes: asset.roots.length ? asset.roots : undefined }],
      nodes: asset.nodes,
      skins: asset.skins,
      cameras: asset.cameras,
      meshes: asset.meshes.map((primitives, index) => ({
        name: asset.meshNames[index],
        primitives,
      })),
      materials: asset.materials,
      samplers: asset.samplers,
      textures: asset.textures,
      extensions: { KHR_lights_punctual: { lights: asset.lights } },
      accessors: asset.buffer.accessors,
      bufferViews: asset.buffer.views,
      images: asset.images,
    },
    bytes,
  );
}

type Resource = IAutoMovieFilmDeliveryPlan.IResource;
