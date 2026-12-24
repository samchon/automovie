import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import type { IBodyGeometry } from "../performance/IBodyGeometry";

/** IAutoMovieMotionHumanStand specifies relaxed fingers and 12 degrees at the elbows.
 * Find the least symmetric abduction clearing the actual trunk and thigh solids.
 */
export function standingArms(
  skeleton: string,
  resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[],
  body: IBodyGeometry,
) {
  const joints: IAutoMovieJointPose[] = [];
  const shoulders: IAutoMovieJointPose[] = [];
  for (const side of ["left", "right"] as const) {
    const upper = {
      bone: `${side}UpperArm` as const,
      flexion: 0,
      abduction: 0,
      twist: 0,
    };
    shoulders.push(upper);
    joints.push(upper, {
      bone: `${side}LowerArm`,
      flexion: 12,
      abduction: 0,
      twist: 0,
    });
    const fingers = handPreset(digitChains(side), "relaxed");
    for (const bone of Object.keys(fingers) as Bone[]) {
      const [flexion, abduction, twist] = fingers[bone]!;
      joints.push({ bone, flexion, abduction, twist });
    }
  }
  const arms = new Set<string>([
    ...joints.map((joint) => joint.bone),
    "leftHand",
    "rightHand",
  ]);
  // The upper arm and thorax meet at the shoulder. Keep the rig's own
  // parent and articulation exclusions when testing the nonadjacent skin.
  // Distances within a hanging arm are invariant to shoulder rotation.
  // They remain part of the independent whole-body self-contact audit.
  const compare = preparePairs(body, null, arms, true);
  const thighs = body.segments.filter((s) => s.bone.endsWith("UpperLeg"));
  const hands = body.segments.filter(
    (s) => arms.has(s.bone) && !s.bone.endsWith("Arm"),
  );
  const lateral = { x: 1, y: 0, z: 0 };
  const digits = hands.flatMap((s) =>
    s.shapes.map((shape) => ({
      bone: s.bone,
      left: s.bone.startsWith("left"),
      span: Physics.preparePhysicalShapeSpan(shape),
    })),
  );
  // Flexion of a planted thigh sweeps its sagittal plane. Its lateral
  // span is unchanged, so a resting finger beside it stays clear as it bends.
  let low = Infinity, high = -Infinity;
  function candidate(abduction: number) {
    const pose = { skeleton, root: null, joints: joints.map((j) =>
      shoulders.includes(j) ? { ...j, abduction } : j) };
    const posed = resolve(pose);
    const frames = new Map<string, ReturnType<typeof Rigid.bone>>(
      posed.map((b) => [b.bone, Rigid.bone(b)]),
    );
    if (!abduction) for (const s of thighs) for (const shape of s.shapes) {
      const span = Physics.preparePhysicalShapeSpan(shape)(
        frames.get(s.bone)!,
        lateral,
      );
      low = Math.min(low, span[0]);
      high = Math.max(high, span[1]);
    }
    for (const digit of digits) {
      const span = digit.span(frames.get(digit.bone)!, lateral);
      if (digit.left ? span[0] < high : span[1] > low) return undefined;
    }
    return compare(frames)?.depth === 0 ? { pose, posed } : undefined;
  }
  const vertical = candidate(0);
  if (vertical) return vertical;
  // On the descending quarter circle toward the body a straight upper
  // arm moves monotonically inward. Bound the upper bracket by the clinical
  // shoulder abduction ROM and verify it clears before bisecting.
  const maxAbduction = Math.min(
    90,
    Rom.leftUpperArm?.abduction?.max ?? 90,
    Rom.rightUpperArm?.abduction?.max ?? 90,
  );
  let lo = 0;
  let hi = maxAbduction;
  let best: ReturnType<typeof candidate>;
  while (hi - lo > Film.FILM_REFINEMENT_ANGLE) {
    const mid = (lo + hi) / 2;
    const result = candidate(mid);
    if (result) {
      best = result;
      hi = mid;
    } else lo = mid;
  }
  return best ?? candidate(hi);
}
