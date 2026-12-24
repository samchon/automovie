/** Refuse an edge or a corner whose faces' normals cancel or overflow. */
export function signedFeatureError(): Error {
  return new Error(
    "Signed mesh features need nonzero normals without overflow.",
  );
}
