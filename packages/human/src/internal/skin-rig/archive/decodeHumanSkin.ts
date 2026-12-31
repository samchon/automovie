import {
  AutoMovieGeometryArrayArchiveOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import { inflateSync } from "fflate/browser";

import { admitHumanSkinRows } from "../admitHumanSkinRows";
import { restoreHumanSkin } from "../restoreHumanSkin";
import type { IHumanSkinDecodeOptions } from "./IHumanSkinDecodeOptions";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { admitStoredHumanJaw } from "./admitStoredHumanJaw";
import { restoreHumanMesh } from "./restoreHumanMesh";
import { restoreHumanSurfaceNet } from "./restoreHumanSurfaceNet";
import { skinArchiveMetadata } from "./skinArchiveMetadata";

/**
 * Read a trusted local preparation, whose integrity and identity are
 * compared before any array is unpacked. The skin owns its arrays.
 */
export function decodeHumanSkin(
  bytes: Uint8Array,
  identity: string,
  maximumBytes: number,
  options?: IHumanSkinDecodeOptions,
): IAutoMovieHumanPreparedSkin {
  if (!Number.isSafeInteger(maximumBytes) || bytes.length > maximumBytes)
    throw new Error("Prepared skin exceeds byte budget");
  const stored = AutoMovieGeometryArrayArchiveOperations.readArrayArchive({
    bytes,
    metadata: skinArchiveMetadata(identity),
    maximumArrayBytes: MAXIMUM_ARRAY_BYTES,
    // One byte more tells a stream that would overflow a full destination.
    inflate: (array, length) =>
      inflateSync(array, { out: new Uint8Array(length + 1) }),
    ...(options?.digest && { digest: options.digest }),
  }).document as IHumanStoredSkin;
  if (
    stored.coordinates.length !== 0 &&
    stored.coordinates.length !== stored.bodyMesh.positions.length
  )
    throw new Error("Prepared skin chart does not match the body");
  // A cropped chart cannot recover its original endpoints from shares.
  // The capture host replaces old archives when their reader refuses them.
  const spans: Float64Array = stored.stationSpans;
  if (
    !(spans instanceof
    Float64Array) ||
    spans.length !== 2 * stored.owners.length
  )
    throw new Error("Prepared skin needs station spans for all owners.");
  for (let i: number = 0; i < spans.length; i += 2)
    if (spans[i]! > spans[i + 1]!)
      throw new Error("Prepared skin has invalid station spans.");
  admitStoredHumanJaw(stored.jaw);
  const bodyMesh: IAutoMovieMesh = restoreHumanMesh(stored.bodyMesh);
  const { skin, positions }: IAutoMovieMesh = bodyMesh;
  if (skin === null) throw new Error("Prepared skin has no weights.");
  admitHumanSkinRows({
    positions,
    joints: skin.joints.length,
    boneIndices: skin.boneIndices,
    weights: skin.weights,
    owners: stored.owners,
    coordinates: stored.coordinates,
  });
  const eyeMeshes = stored.eyeMeshes.map((eye) => ({
    ...eye,
    mesh: restoreHumanMesh(eye.mesh),
  }));
  const mouthMeshes = stored.mouthMeshes.map((part) => ({
    ...part,
    mesh: restoreHumanMesh(part.mesh),
  }));
  const meshes: readonly IAutoMovieMesh[] = [
    bodyMesh,
    ...eyeMeshes.map(({ mesh }) => mesh),
    ...mouthMeshes.map(({ mesh }) => mesh),
  ];
  if (meshes.length !== stored.model.parts.length)
    throw new Error("Prepared skin part count differs from mesh count");
  const { surfacePaths, ...data } = stored;
  return restoreHumanSkin({
    ...data,
    ...(surfacePaths && { surfaceNet: restoreHumanSurfaceNet(surfacePaths, positions.length / 3, stored.owners.length) }),
    bodyMesh,
    eyeMeshes,
    mouthMeshes,
    stages: [],
    model: {
      ...stored.model,
      parts: stored.model.parts.map(
        (part, i): IAutoMovieModelPart => ({
          ...part,
          geometry: { type: "mesh", mesh: meshes[i]! },
        }),
      ),
    },
  });
}

/** Bytes that the arrays of one skin may take, as many as the host lets an archive have. */
const MAXIMUM_ARRAY_BYTES: number = AutoMovieGeometryMath.pow(2, 30);
