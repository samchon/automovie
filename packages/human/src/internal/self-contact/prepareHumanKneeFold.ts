import {
  AutoMovieGeometryRigidTransform as R,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryImplicitSkinning as Contact,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";

/**
 * Spread flexion over the back of the knee before the bake inverts the
 * skin map. A rigid blend with a steep weight gradient folds the skin
 * through itself here, before either implicit field detects penetration.
 */
export function prepareHumanKneeFold(
  context: Pick<IHumanContactBakeContext, "restBones" | "jointAxes" | "positions" | "vertexRegions">,
  job: IHumanContactBakeJob,
): ((angle: number) => Contact.RefineProjection | undefined) | undefined {
  if (job.bone !== "leftLowerLeg" && job.bone !== "rightLowerLeg") return;
  const side = job.bone === "leftLowerLeg" ? "left" : "right";
  const joint = context.restBones.find(
    (b: IAutoMovieResolvedBone) => b.bone === job.bone,
  );
  const hip = context.restBones.find(
    (b: IAutoMovieResolvedBone) => b.bone === `${side}UpperLeg`,
  );
  const ankle = context.restBones.find(
    (b: IAutoMovieResolvedBone) => b.bone === `${side}Foot`,
  );
  const hinge = context.jointAxes[job.bone]?.flexion;
  if (!joint || !hip || !ankle || !hinge || job.pairs.length !== 1) return;
  const origin = joint.worldPosition;
  const length = Math.min(
    V.distance(origin, ankle.worldPosition),
    V.distance(origin, hip.worldPosition),
  );
  if (!(length > 0)) return;
  const axis = V.normalize(R.prepareDirection(R.bone(joint))(hinge));
  const back = V.normalize(
    V.cross(V.subtract(hip.worldPosition, ankle.worldPosition), axis),
  );
  const up = V.cross(axis, back);
  const [lower, upper] = job.pairs[0]!;
  const { positions, vertexRegions } = context;
  const vertices: number[] = [];
  const rows: number[] = [];
  // The patella and the ends of both segments retain the existing pose.
  // Feather the transition on both axes in units of the shorter segment.
  for (let i = 0; i < vertexRegions.length; ++i) {
    if (vertexRegions[i] !== lower && vertexRegions[i] !== upper) continue;
    const dx = positions[3 * i]! - origin.x;
    const dy = positions[3 * i + 1]! - origin.y;
    const dz = positions[3 * i + 2]! - origin.z;
    const x = dx * up.x + dy * up.y + dz * up.z;
    const y = dx * back.x + dy * back.y + dz * back.z;
    // Centre the fade on the hinge plane. A strip that is still partly
    // driven by the rigid blend a full 3% behind it can reverse at 150°.
    const gain = smooth(0.5 + y / (0.06 * length));
    if (gain === 0 || Math.abs(x) >= 0.9 * length) continue;
    vertices.push(i);
    rows.push(x, y, gain);
  }
  if (!vertices.length) return;
  return (angle: number): Contact.RefineProjection | undefined => {
    if (angle <= 0) return;
    const half = angle * Math.PI / 360;
    const c = Math.cos(half);
    const s = Math.sin(half);
    // A contact front at depth y reaches y*tan(half) along the limb.
    // Extend support as the opposing calf and thigh come together.
    const reach = Math.min(0.9, 0.32 + 0.19 * s / c);
    return (posed, contact) => {
      // Merge the two sorted supports, retaining every unaffected shift.
      const capacity = vertices.length + contact.vertices.length;
      const ids = new Int32Array(capacity);
      const shifts = new Float64Array(3 * capacity);
      let count = 0;
      let a = 0;
      let b = 0;
      while (a < vertices.length || b < contact.vertices.length) {
        const index = Math.min(
          vertices[a] ?? Infinity,
          contact.vertices[b] ?? Infinity,
        );
        const out = 3 * count;
        ids[count++] = index;
        if (index === contact.vertices[b]) {
          for (let d = 0; d < 3; ++d)
            shifts[out +
            d] = contact.shifts[3 * b +
            d]!;
          ++b;
        }
        if (index !== vertices[a]) continue;
        const x = rows[3 * a]!;
        const y = rows[3 * a + 1]!;
        const gain = rows[3 * a +
          2]! *
          smooth((reach - Math.abs(x) / length) / 0.22);
        ++a;
        if (!gain) {
          if (index !== contact.vertices[b - 1]) --count;
          continue;
        }
        // In the angle bisector frame, longitudinal separation is
        // c*x - s*y*w. Its derivative stays positive for fixed depth y
        // when the transition length exceeds y*tan(half). Restore the
        // lost posterior depth at the centre and fade it with 1-w².
        const width = Math.hypot(0.095 * length, 1.25 * Math.max(0, y) * s / c);
        const w = Math.tanh(x / width);
        const u = c * x - s * y * w;
        const v = c * y + s * x * w + (1 - c) * y * (1 - w * w);
        const along = c * u + s * v - x;
        const behind = c * v - s * u - y;
        for (let d = 0; d < 3; ++d) {
          const axis = COMPONENTS[d]!;
          const desired = positions[3 * index +
            d]! +
            along * up[axis] +
            behind * back[axis];
          const delta = desired - posed[3 * index + d]!;
          shifts[out + d] = shifts[out + d]! * (1 - gain) + delta * gain;
        }
      }
      return {
        vertices: ids.subarray(0, count),
        shifts: shifts.subarray(0, 3 * count),
      };
    };
  };
}

const COMPONENTS = ["x", "y", "z"] as const;

function smooth(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}
