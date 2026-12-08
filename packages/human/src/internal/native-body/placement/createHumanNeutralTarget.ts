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
 *   `overrides`.
 * - Floor-contact joints matching `referenceKeepPattern` (such as standing
 *   toes resting flat on the floor) retain their reference chain rotation.
 * - Querying any segment outside `boundJoints` throws a domain error rather
 *   than silently fabricating an identity rotation.
 */
export function createHumanNeutralTarget(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  boundJoints: readonly string[],
  overrides: ReadonlyMap<string, AutoMovieMatrix3Tuple>,
  referenceKeepPattern: RegExp = /toe\.(proximal|distal)$/,
): (name: string) => AutoMovieMatrix3Tuple {
  const boundSet: ReadonlySet<string> = new Set(boundJoints);
  const referenceByName: ReadonlyMap<string, AutoMovieMatrix3Tuple> = new Map(
    chain.map(
      (joint: IAutoMovieHumanSegmentJoint): [string, AutoMovieMatrix3Tuple] => [
        joint.name,
        joint.rotation,
      ],
    ),
  );
  return (name: string): AutoMovieMatrix3Tuple => {
    const override: AutoMovieMatrix3Tuple | undefined = overrides.get(name);
    if (override !== undefined) return override;
    if (referenceKeepPattern.test(name)) {
      const refRotation: AutoMovieMatrix3Tuple | undefined =
        referenceByName.get(name);
      if (refRotation === undefined)
        throw new Error("neutral target: missing reference joint " + name);
      return refRotation;
    }
    if (boundSet.has(name)) return HUMAN_SEGMENT_FRAME_IDENTITY;
    throw new Error("neutral target: " + name + " is not a bound joint");
  };
}
