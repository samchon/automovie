import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";

/**
 * Create the Neutral-0 target rotation resolver for bound joints (`AutoMovieHumanF1Bind`).
 *
 * Scientific and anatomical basis (`Source` + `Derived`):
 * - Every bound joint defaults to Neutral-0 (`I_3`), aligning its ISB frame
 *   with its parent.
 * - Joints whose neutral orientation requires skin-clearance or anatomical
 *   resting posture (e.g. glenohumeral hip-clearance abduction, first
 *   carpometacarpal skin adduction) receive explicit caller-solved rotations in
 *   `overrides`. A deferred solve runs once on the first successful read.
 * - Floor-contact joints matching `referenceKeepPattern` (such as standing
 *   toes resting flat on the floor) retain their reference chain rotation.
 * - Querying any segment outside `boundJoints` throws a domain error rather
 *   than silently fabricating an identity rotation.
 */
export function createHumanNeutralTarget(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  boundJoints: readonly string[],
  overrides: ReadonlyMap<string, AutoMovieMatrix3Tuple | (() => AutoMovieMatrix3Tuple)>,
  referenceKeepPattern: RegExp = /toe\.(proximal|distal)$/,
): (name: string) => AutoMovieMatrix3Tuple {
  const boundSet: ReadonlySet<string> = new Set(boundJoints);
  const keep: RegExp = new RegExp(
    referenceKeepPattern.source,
    referenceKeepPattern.flags,
  );
  const reference: Map<string, AutoMovieMatrix3Tuple> = new Map();
  for (const joint of chain)
    if (boundSet.has(joint.name)) reference.set(joint.name, joint.rotation);
  const resolved: Map<string, AutoMovieMatrix3Tuple> = new Map();
  return (name: string): AutoMovieMatrix3Tuple => {
    if (!boundSet.has(name))
      throw new Error("neutral target: " + name + " is not a bound joint");
    const previous: AutoMovieMatrix3Tuple | undefined = resolved.get(name);
    if (previous !== undefined) return previous;
    const override: AutoMovieMatrix3Tuple | (() => AutoMovieMatrix3Tuple) | undefined =
      overrides.get(name);
    if (override !== undefined) {
      const rotation: AutoMovieMatrix3Tuple =
        typeof override === "function" ? override() : override;
      resolved.set(name, rotation);
      return rotation;
    }
    keep.lastIndex = 0;
    if (keep.test(name)) {
      const refRotation: AutoMovieMatrix3Tuple | undefined = reference.get(
        name,
      );
      if (refRotation === undefined)
        throw new Error("neutral target: missing reference joint " + name);
      resolved.set(name, refRotation);
      return refRotation;
    }
    return HUMAN_SEGMENT_FRAME_IDENTITY;
  };
}
