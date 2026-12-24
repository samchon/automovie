import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { prepareDigitRig } from "../human-digit/prepareDigitRig";
import type { IPowerLink } from "./IPowerLink";

// Sequential closure from IAutoMovieCurlChainUntilContact. Only the suffix
// starting at the current pivot can move. The last reading includes every
// capsule, even when an earlier joint stopped at its range limit.
export function curlPowerDigit(
  id: string,
  links: readonly IPowerLink[],
  wrist: Frame,
  distance: Physics.SegmentDistance,
  step: number,
  oppose: boolean | "clasp" = false,
): Pick<Motion.IPowerDigit, "joints" | "gap"> | null {
  const chain: IAutoMovieSkeleton = {
    id,
    bones: links.map(({ record }, i) =>
      i === 0 ? { ...record, parent: null } : record,
    ),
  };
  const resolve = prepareDigitRig(chain, links.map(({ record }) => record.bone),
    AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame).preparePose({
    skeleton: id, root: Transform.of(wrist.position, wrist.rotation), joints: [],
  });
  const cores = links.map(({ capsule }) => Physics.modelSolidCore(capsule));
  const joints: IAutoMovieJointPose[] = links.map(({ record }) => ({
    bone: record.bone,
    flexion: 0,
    abduction: 0,
    twist: 0,
  }));

  // FCL ae86ecde sphere_capsule-inl.h:70-105 and
  // test/test_fcl_signed_distance.cpp:122-164. Measure the posed core
  // against the sphere, then subtract the phalanx radius once.
  let reach: number = 0;
  function read(first: number, bindReach: boolean): number {
    const pose: IAutoMovieResolvedBones = resolve(joints);
    const pivot = pose[Index[joints[first]!.bone]]!.worldPosition;
    let least: number = Infinity;
    for (let i = first; i < joints.length; ++i) {
      const place = Rigid.preparePoint(
        Rigid.bone(pose[Index[joints[i]!.bone]]!),
      );
      const core = cores[i]!;
      const a = place(core.points[0]!);
      const b = place(core.points[1]!);
      if (bindReach)
        reach = Math.max(reach, V.distance(pivot, a), V.distance(pivot, b));
      least = Math.min(least, distance(a, b) - core.radius);
    }
    return least;
  }

  for (const [i, link] of links.entries()) {
    const joint = joints[i]!;
    // A partner's palm occupies the flat thumb path. Open the basal
    // joint across the web and curl the two remaining phalanges from
    // that pose. The final distance still measures the entire thumb.
    if (oppose && i === 0) {
      const limits = Rom.readJointRomConstraint(
        link.record.bone,
        link.record.constraint,
      );
      // A reciprocal clasp needs both webs open. Flex the first ray
      // in opposition and turn it away from the partner's thumb.
      joints[i] = link.clamp({ ...joint,
        flexion: (oppose === "clasp" ? limits?.flexion?.max : limits?.flexion?.min) ?? 0,
        abduction: limits?.abduction?.max ?? 0,
        twist: oppose === "clasp" ? (limits?.twist?.min ?? 0) : 0 });
      continue;
    }
    const limit: number = link.maximum;
    reach = 0;
    let open: number = read(i, true);
    if (!(Math.abs(open) < Infinity && reach < Infinity)) return null;
    // At neutral a wide basal ray can already cross the object. Seek a
    // clear extension or spread within its admitted range and bracket
    // contact from that side. Preserve the signed miss if none clears.
    if (i === 0 && open < 0) {
      const limits = Rom.readJointRomConstraint(
        link.record.bone,
        link.record.constraint,
      );
      const extension = limits?.flexion?.min ?? 0;
      const spread = limits?.abduction;
      for (const [flexion, abduction] of [
        [extension, 0],
        [0, spread?.max ?? 0],
        [0, spread?.min ?? 0],
        [extension, spread?.max ?? 0],
        [extension, spread?.min ?? 0],
      ] as const) {
        const span = Math.abs(flexion) + Math.abs(abduction);
        if (!span) continue;
        const gapAt = (angle: number): number => {
          const u = 1 - angle / span;
          joints[0] =
            link.clamp({ ...joint, flexion: u * flexion, abduction: u * abduction });
          return read(0, false);
        };
        const clear = gapAt(0);
        if (clear <= 0) continue;
        const resolution = Rom.ROM_TOLERANCE / 2;
        const bracket = Math3.bracketedCrossing({
          f: gapAt,
          past: (value: number) => value <= 0,
          low: 0,
          high: span,
          known: { low: clear, high: open },
          tolerance: resolution,
        });
        if (gapAt(Math.max(0, bracket.low - resolution)) >= 0) break;
      }
      if (read(0, false) >= 0) break;
      joints[0] = joint;
    }
    // FCL ae86ecde triangle_motion_bound_visitor-inl.h:128-147,
    // mesh_conservative_advancement_traversal_node-inl.h:150-164 and
    // test/test_fcl_collision.cpp:124-143. Pivot distance bounds the
    // rotational lever. Skip whole steps no longer than the open arc.
    const rate: number = reach * Q.DEG2RAD;
    function gap(angle: number): number {
      joint.flexion = angle;
      return read(i, false);
    }
    let low: number = 0;
    while (open > 0 && low < limit) {
      const clear: number = rate === 0 ? limit : open / rate;
      // A subnormal step can overflow the count even for a short clear
      // arc. Use the arc itself when whole steps cannot be represented.
      const count: number = Math.floor(clear / step);
      const advance: number = count > Number.MAX_SAFE_INTEGER
        ? clear
        : Math.max(1, count) * step;
      const trial: number = low + advance;
      const high: number = trial > low
        ? Math.min(limit, trial)
        : Math3.adjacentFloat64(low, true);
      const next: number = gap(high);
      if (!(Math.abs(next) < Infinity)) return null;
      // A tangency can round to opposite sides in wrist and full-body FK.
      // Keep half the angular resolution for the bracket and the other
      // half for clearance on its open side. Never move an embedded start.
      const resolution = Rom.ROM_TOLERANCE / 2;
      if (next <= 0) {
        const bracket = Math3.bracketedCrossing({
          f: gap,
          past: (value: number) => value <= 0,
          low,
          high,
          known: { low: open, high: next },
          tolerance: resolution,
        });
        joint.flexion = Math.max(0, bracket.low - resolution);
        break;
      }
      open = next;
      low = high;
    }
    const admitted = link.clamp(joint);
    if (
      admitted.flexion !== joint.flexion ||
      admitted.abduction !== 0 ||
      admitted.twist !== 0
    )
      return null;
  }
  const gap: number = read(0, false);
  if (!(Math.abs(gap) < Infinity)) return null;
  return {
    gap,
    joints: joints.map(({ bone, flexion, abduction, twist }, i) => ({
      bone,
      flexion: flexion!,
      abduction: abduction!,
      twist: twist!,
      maximum: links[i]!.maximum,
    })),
  };
}
