import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IHumanParameterRig } from "./IHumanParameterRig";

/**
 * Read a stored parameter rig without making it again. Null, so that the caller makes
 * it, when the bytes are of another input or SDK or hold no such rig.
 */
export function decodeHumanParameterRig(
  bytes: Uint8Array,
  expectedInputDigest: string,
  expectedSdkIdentity: string,
): IHumanParameterRig | null {
  try {
    const { sdkIdentity, inputDigest, rig } =
      AutoMovieGeometryPlainContentOperations.decodePlainContent(
        bytes,
      ) as Record<string, unknown>;
    return sdkIdentity === expectedSdkIdentity &&
      inputDigest === expectedInputDigest &&
      isValidParameterRig(rig)
      ? rig
      : null;
  } catch {
    return null;
  }
}

function isValidParameterRig(value: unknown): value is IHumanParameterRig {
  if (value === null || typeof value !== "object") return false;
  const rig: Record<string, unknown> = value as Record<string, unknown>;
  const skeleton: unknown = rig.skeleton;
  if (skeleton === null || typeof skeleton !== "object") return false;
  const skel: Record<string, unknown> = skeleton as Record<string, unknown>;
  if (
    !Array.isArray(skel.bones) ||
    skel.bones.length === 0 ||
    !Array.isArray(skel.centerlines) ||
    !Array.isArray(skel.helpers)
  )
    return false;
  if (!Array.isArray(rig.bind) || !Array.isArray(rig.observations))
    return false;
  const measures: unknown = rig.measures;
  if (measures === null || typeof measures !== "object") return false;
  const m: Record<string, unknown> = measures as Record<string, unknown>;
  return (
    (m.sex === "female" || m.sex === "male") &&
    typeof m.stature === "number" &&
    m.stature > 0
  );
}
