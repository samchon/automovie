import { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";
import { deflateSync } from "fflate/browser";

import type { IHumanSkinEncodeOptions } from "./IHumanSkinEncodeOptions";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { skinArchiveMetadata } from "./skinArchiveMetadata";
import { storeHumanMesh } from "./storeHumanMesh";

/**
 * Write a prepared skin as an archive of arrays. Every array returns bit for bit,
 * and what follows from the rest is left out: the shared skeleton, the rig and the
 * meshes of the model, and the padding of the influences.
 */
export function encodeHumanSkin(
  prepared: IAutoMovieHumanPreparedSkin,
  identity: string,
  maximumBytes: number,
  options?: IHumanSkinEncodeOptions,
): Uint8Array<ArrayBuffer> {
  const metadata = skinArchiveMetadata(identity);
  const observe = options?.onSubStage;
  const begin: number = observe === undefined ? 0 : performance.now();
  const forms: Map<
    ArrayBufferView,
    AutoMovieGeometryArrayArchiveOperations.IForm
  > = new Map();
  const {
    coordinate: _coordinate,
    locate: _locate,
    instantiate: _instantiate,
    stages: _stages,
    bodyMesh,
    eyeMeshes,
    mouthMeshes,
    model,
    ...data
  } = prepared;
  const { skeleton: _skeleton, rig: _rig, parts, ...properties } = model;
  forms.set(data.coordinates, { stride: 3 });
  const document: IHumanStoredSkin = {
    ...data,
    ...(options?.includeCoordinates === false && {
      coordinates: new Float64Array(0),
    }),
    bodyMesh: storeHumanMesh(bodyMesh, forms),
    eyeMeshes: eyeMeshes.map((eye) => ({
      ...eye,
      mesh: storeHumanMesh(eye.mesh, forms),
    })),
    mouthMeshes: mouthMeshes.map((part) => ({
      ...part,
      mesh: storeHumanMesh(part.mesh, forms),
    })),
    model: {
      ...properties,
      parts: parts.map(
        (
          { geometry: _geometry, ...part }: IAutoMovieModelPart,
        ): Omit<IAutoMovieModelPart, "geometry"> => part,
      ),
    },
  };
  const stored: number = observe === undefined ? 0 : performance.now();
  observe?.({
    stage: "encode",
    subStage: "store",
    milliseconds: stored - begin,
    counts: { meshes: 1 + eyeMeshes.length + mouthMeshes.length },
  });
  const bytes: Uint8Array<ArrayBuffer> =
    AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({
      document,
      metadata,
      forms,
      maximumBytes,
      deflate: (array) => deflateSync(array, { level: 1 }),
      ...(options?.digest && { digest: options.digest }),
    });
  observe?.({
    stage: "encode",
    subStage: "write",
    milliseconds: performance.now() - stored,
    counts: { bytes: bytes.length },
  });
  return bytes;
}
