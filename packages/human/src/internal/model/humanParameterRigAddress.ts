import { HUMAN_PARAMETER_RIG_VERSION } from "./HUMAN_PARAMETER_RIG_VERSION";

/**
 * Derive the immutable content-addressed storage key for a calibrated parameter rig.
 *
 * Binds the storage prefix, hand-bumped format version, compiler SDK identity,
 * and the canonical digest of its placement.
 */
export function humanParameterRigAddress(
  rigInputDigest: string,
  sdkIdentity: string,
  digest: (value: unknown) => string,
): string {
  return digest([
    "automovie-parameter-rig",
    HUMAN_PARAMETER_RIG_VERSION,
    sdkIdentity,
    rigInputDigest,
  ]);
}
