/**
 * Name a stored parameter rig by the SDK that made it and the digest of its placement.
 */
export function humanParameterRigAddress(
  rigInputDigest: string,
  sdkIdentity: string,
  digest: (value: unknown) => string,
): string {
  return digest([
    "automovie-parameter-rig",
    sdkIdentity,
    rigInputDigest,
  ]);
}
