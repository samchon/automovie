import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanParameterRig } from "./IHumanParameterRig";
import { humanBranches } from "./humanBranches";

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
  if ((m.sex !== "female" && m.sex !== "male") || !scalar(m.stature) ||
    m.stature <= 0 || skel.helpers.length !== 0) return false;
  // The parameter producer emits both paths in branch order, before any
  // appearance or twist helpers are added. Validate the two frames against
  // the same declaration without redoing calibration or frame transport.
  const { skeleton: { bones, centerlines }, observations, bind } = value as IHumanParameterRig;
  const names = new Set<string>();
  let line = 0;
  let index = 0;
  let valid = true;
  humanBranches((region, side, parent, groups, end) => {
    if (!valid) return;
    const id = groups[0]![0]!;
    for (const path of [centerlines[line], bind[line]]) {
      if (!path || path.id !== id || path.region !== region || path.side !== side ||
        !Array.isArray(path.stations) || path.stations.length !== groups.length + 1) {
        valid = false;
        return;
      }
      for (const [i, station] of path.stations.entries()) {
        const joints = groups[i] ?? [];
        if (!station || station.id !== (joints[0] ?? end ?? `${id}End`) ||
          !point(station.position) || !point(station.tangent) || !point(station.transverse) ||
          !Array.isArray(station.helpers) || station.helpers.length !== 0 ||
          !Array.isArray(station.joints) || station.joints.length !== joints.length ||
          joints.some((joint, j) => joint !== station.joints[j])) {
          valid = false;
          return;
        }
      }
    }
    ++line;
    for (const group of groups)
      for (const joint of group) {
        const row = bones[index++];
        if (!row || row.bone !== joint || row.parent !== parent || !scalar(row.length) ||
          row.length < 0 || !transform(row.rest) || !transform(row.anatomicalToRest)) {
          valid = false;
          return;
        }
        names.add(joint);
        parent = joint;
      }
  });
  if (!valid || line !== bind.length || line !== centerlines.length ||
    index !== bones.length || names.size !== observations.length) return false;
  for (const row of observations)
    if (!row || !names.delete(row.joint) || row.posture !== "T" ||
      row.frame !== "left-up-forward-m" || !point(row.center) ||
      !point(row.toward) || !point(row.transverse)) return false;
  return true;
}

function scalar(value: unknown): value is number {
  return typeof value === "number" && Math.abs(value) < Infinity;
}

function point(value: IAutoMovieVector3 | undefined): boolean {
  return !!value && scalar(value.x) && scalar(value.y) && scalar(value.z);
}

function transform(value: IAutoMovieTransform): boolean {
  return !!value && point(value.translation) && point(value.scale) &&
    point(value.rotation) && scalar(value.rotation.w);
}
