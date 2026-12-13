import type {
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "../../rotation/quaternion/identity";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { IPoseFrames } from "./IPoseFrames";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedPoseReading } from "./IPreparedPoseReading";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { createPoseFrames } from "./createPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";
import { prepareReadPreparedPose } from "./prepareReadPreparedPose";

/**
 * Snapshot the complete authoring input once. Each request supplies the
 * consumed channels and composes only their shared ancestor closure.
 * A position needs its parent's frame but no rotation of its own. A rotation
 * needs only the ancestor rotations. Sibling demands share those ancestors.
 * The prepared rig has already validated the clinical bases.
 */
export function prepareReadPoseChannels(
  rig: IPreparedSkeletonRig,
): (pose: IAutoMoviePose) => IPreparedPoseReading {
  const compose: ReturnType<typeof prepareComposePoseFrames> =
    prepareComposePoseFrames(rig.tables);
  const read: ReturnType<typeof prepareReadPreparedPose> =
    prepareReadPreparedPose(rig);
  const neutral: IAutoMovieQuaternion = identity();
  return (pose: IAutoMoviePose): IPreparedPoseReading => {
    // Each row holds the last authored tuple and its presence flags.
    // A null axis is not clinical zero in a nonzero rest frame.
    const local: Float64Array = new Float64Array(4 * rig.tables.count);
    const joints: readonly IAutoMovieJointPose[] = pose.joints;
    for (const joint of joints) {
      const { bone, flexion, abduction, twist }: IAutoMovieJointPose = joint;
      const row: number = rig.rows[BONE_INDEX[bone]] ?? -1;
      if (row < 0) continue;
      const q: number = 4 * row;
      local[q] = flexion === null ? 0 : flexion;
      local[q + 1] = abduction === null ? 0 : abduction;
      local[q + 2] = twist === null ? 0 : twist;
      local[q + 3] = 8 | (flexion === null ? 1 : 0) |
        (abduction === null ? 2 : 0) | (twist === null ? 4 : 0);
    }
    const root: IAutoMoviePose["root"] = pose.root;
    const turn: IAutoMovieQuaternion = root?.rotation ?? neutral;
    const shift: IAutoMovieVector3 = root?.translation ?? ZERO;
    const basis: IAutoMovieQuaternion = { x: turn.x, y: turn.y, z: turn.z, w: turn.w };
    const origin: IAutoMovieVector3 = { x: shift.x, y: shift.y, z: shift.z };

    // A single-channel request and a prepared set both supply the last
    // input to FK. All writes belong to this request, never to a prior read.
    return read((
      demand?: IPreparedPoseDemand | number,
      channel?: "position" | "rotation",
    ): IPoseFrames => {
      const frames: IPoseFrames = createPoseFrames(rig.tables.count);
      const output: Float64Array = frames.local;
      function articulate(row: number): void {
        const q: number = 4 * row;
        const flags: number = local[q + 3]!;
        if (flags === 0) output[q + 3] = 1;
        else rig.joints[rig.bones[row]!]!.admitInto(
          output,
          q,
          (flags & 1) === 0 ? local[q]! : null,
          (flags & 2) === 0 ? local[q + 1]! : null,
          (flags & 4) === 0 ? local[q + 2]! : null,
        );
      }
      // Composition reads the four articulation scalars before replacing
      // the same row with its local rotation.
      function branch(row: number, kind?: "position" | "rotation"): void {
        const parent: number = rig.tables.parents[row]!;
        if (parent >= 0) branch(parent, kind === "rotation" ? kind : undefined);
        if (kind !== "position") articulate(row);
        compose(output, basis, origin, frames, row, kind);
      }
      if (typeof demand === "number") branch(demand, channel);
      else if (demand?.closure !== undefined) {
        for (const row of demand.closure) {
          articulate(row);
          compose(output, basis, origin, frames, row);
        }
      } else {
        for (let row: number = 0; row < rig.tables.count; ++row) articulate(row);
        compose(output, basis, origin, frames);
      }
      return frames;
    });
  };
}
