import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

/**
 * Address a result by what it is, the SDK that makes it and the digest of its inputs,
 * delegating to `AutoMovieGeometryPlainContentOperations.digestPlainContent` over the
 * canonical 3-tuple `[name, sdkIdentity, identity]`.
 */
export function jobAddress(
  name: string,
  identity: string,
  sdkIdentity: string,
): string {
  return Plain.digestPlainContent([name, sdkIdentity, identity]);
}
