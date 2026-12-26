import { SignedMeshFeatureError } from "./SignedMeshFeatureError";

/** Refuse an edge or a corner whose faces' normals cancel or overflow. */
export function signedFeatureError(): Error {
  return new SignedMeshFeatureError(
    "Signed mesh features need nonzero normals without overflow.",
  );
}
