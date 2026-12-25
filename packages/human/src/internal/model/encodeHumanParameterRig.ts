import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IHumanParameterRig } from "./IHumanParameterRig";

/**
 * Encode a parameter rig with the input and the SDK that it was made from.
 *
 * Every number keeps its bits, so a restored rig has the digest of a fresh one.
 */
export function encodeHumanParameterRig(
  rig: IHumanParameterRig,
  inputDigest: string,
  sdkIdentity: string,
): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(
    AutoMovieGeometryPlainContentOperations.encodePlainContent({
      sdkIdentity,
      inputDigest,
      rig,
    }).bytes,
  );
}
