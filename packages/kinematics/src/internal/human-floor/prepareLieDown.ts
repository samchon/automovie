import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { prepareLongRoll } from "../human-tumble/prepareLongRoll";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { prepareFloorCurve } from "./prepareFloorCurve";

const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const zero = { x: 0, y: 0, z: 0 };

export function prepareLieDown(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "lieDown" }>,
  rig: IRig, placement: Frame, entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action: name, instants, interval } = action.row;
  const { route, start, on } = part.props;
  const fail = (reason: string) => motionFailure(
    "motion.lieDown",
    "parameter",
    name,
    "a standing descent to the floor",
    reason,
    ["props", "route"],
  );
  const geometry = rig.geometry ?? rig.segments;
  if (
    !geometry ||
    !rig.skeleton ||
    !rig.resolve ||
    on ||
    action.row.entryBase !== "standing"
  )
    return fail("A floor descent needs standing geometry and a level ground plane.");
  const destination = route.at(-1)?.posture;
  const sitting = destination === "sitLong" ||
    destination === "sitCrossed" ||
    destination === "sitSide";
  const lateral = route.length === 3 && route[1]?.posture === "supine" &&
    (destination === "lateralLeft" || destination === "lateralRight");
  const supine = route[0]?.posture === "sit" &&
    (lateral || (route.length === 2 && (sitting || destination === "supine")));
  const prone = route.length === 3 && route[0]?.posture === "kneel" &&
    route[1]?.posture === "quadruped" && route[2]?.posture === "prone";
  if (!supine && !prone)
    return fail("The route needs a seated roll or a kneeling transfer through both hands.");
  const times = new Map(instants.map((item) => [item.name, item.filmSecond]));
  const knots = [start, ...route.map((item) => item.time)].map(
    (key) => times.get(key) ?? NaN,
  );
  if (
    knots.some((time, i) => !Number.isFinite(time) || (i > 0 && time <= knots[i - 1]!))
  )
    return fail("The floor stages must be strictly ordered.");
  const skeleton = rig.skeleton.id;
  const solve = rig.resolve;
  const rest = solve({ skeleton, root: null, joints: [...entered] });
  const point = (id: string): Vector => rigSite(rig, rest, id)!.position;
  const hips = point("hips");
  const seat = point("seat");
  const heel = point("heelLeft");
  const knee = point("leftLowerLeg");
  const hip = point("leftUpperLeg");
  const thigh = V.subtract(knee, hip);
  const lower = V.subtract(heel, knee);
  const world = Rigid.prepareCompose(placement);
  const support = { kind: "ground" as const, height: placement.position.y };
  const contacts: Reader.IContact[] = [];
  const base = { performer, action: name, support, counterpart: null };
  const sides = ["left", "right"] as const;
  const left = rig.skeleton.bones.find((item) => item.bone === "leftUpperLeg");
  const right = rig.skeleton.bones.find(
    (item) => item.bone === "rightUpperLeg",
  );
  const entryMap = new Map(entered.map((joint) => [joint.bone, joint]));
  // A shoulder adjustment can separate only pairs involving an arm.
  // Leave unrelated collisions to the whole-body audit.
  const arms = new Set<string>();
  for (const { bone } of geometry.segments) {
    for (
      let id: Bone | null = bone as Bone;
      id;
      id = rig.parents.get(id) ?? null
    ) {
      if (id !== "leftUpperArm" && id !== "rightUpperArm") continue;
      arms.add(bone);
      break;
    }
  }
  const selfPairs = preparePairs(geometry, null, arms);
  const segSlots = geometry.segments.filter((seg) => seg.shapes.length)
    .map(({ bone }) => ({ bone, index: Index[bone as Bone] }));
  function clearAbduction(
    hipAngle: number, kneeAngle: number, armFlex: number,
    loAbd: number, hiAbd: number,
    extra?: { ankle?: number; spine?: number; chest?: number },
  ): number {
    const targetDepth = Film.FILM_SELF - Film.FILM_REFINEMENT;
    function selfDepth(abd: number): number {
      const pose = joints(hipAngle, kneeAngle, armFlex, { ...extra, abd });
      const resolved = solve({ skeleton, root: null, joints: pose });
      const frames = new Map<string, Frame>();
      for (const { bone, index } of segSlots) {
        const j = resolved[index];
        if (j) frames.set(bone, Rigid.bone(j));
      }
      return selfPairs(frames, frames)?.depth ?? 0;
    }
    if (selfDepth(loAbd) <= targetDepth) return loAbd;
    let lo = loAbd, hi = hiAbd;
    while (hi - lo > Film.FILM_REFINEMENT_ANGLE) {
      const mid = (lo + hi) / 2;
      if (selfDepth(mid) > targetDepth) lo = mid;
      else hi = mid;
    }
    return hi;
  }
  const armAbdMax = Math.min(
    90,
    (rig.skeleton.bones.find((b) => b.bone === "leftUpperArm")?.constraint ?? Rom.leftUpperArm)?.abduction?.max ?? 0,
    (rig.skeleton.bones.find((b) => b.bone === "rightUpperArm")?.constraint ?? Rom.rightUpperArm)?.abduction?.max ?? 0,
  );
  const armFlexMax = Math.min(
    (rig.skeleton.bones.find((b) => b.bone === "leftUpperArm")?.constraint ?? Rom.leftUpperArm)?.flexion?.max ?? 0,
    (rig.skeleton.bones.find((b) => b.bone === "rightUpperArm")?.constraint ?? Rom.rightUpperArm)?.flexion?.max ?? 0,
  );
  const armAbd = {
    left: entryMap.get("leftUpperArm")?.abduction ?? 0,
    right: entryMap.get("rightUpperArm")?.abduction ?? 0,
  };
  function joints(
    hipAngle: number, kneeAngle: number, arm: number,
    extra?: { ankle?: number; spine?: number; chest?: number; abd?: number },
  ): IAutoMovieJointPose[] {
    const result: IAutoMovieJointPose[] = [];
    const ankle = extra?.ankle ?? 0;
    const abd = extra?.abd;
    for (const side of sides) {
      result.push(
        { bone: `${side}UpperLeg`, flexion: hipAngle, abduction: 0, twist: 0 },
        { bone: `${side}LowerLeg`, flexion: kneeAngle, abduction: 0, twist: 0 },
        { bone: `${side}Foot`, flexion: ankle, abduction: 0, twist: 0 },
        {
          bone: `${side}UpperArm`,
          flexion: arm,
          abduction: abd !== undefined
            ? Math.max(armAbd[side], abd)
            : armAbd[side],
          twist: 0,
        },
      );
    }
    if (extra?.spine !== undefined || extra?.chest !== undefined) {
      result.push(
        { bone: "spine", flexion: extra.spine ?? 0, abduction: 0, twist: 0 },
        { bone: "chest", flexion: extra.chest ?? 0, abduction: 0, twist: 0 },
      );
    }
    return result;
  }
  const restAbd = supine
    ? clearAbduction(0, 0, 0, Math.min(armAbd.left, armAbd.right), armAbdMax)
    : 0;
  armAbd.left = Math.max(armAbd.left, restAbd);
  armAbd.right = Math.max(armAbd.right, restAbd);
  // Fold both hips to their common clinical limit to bring the heels as
  // close to the seat as the standing rig allows. Rotate the shank about
  // the knee until the heel and seat lie on the same horizontal plane.
  const flex = Math.min(
    (left?.constraint ?? Rom.leftUpperLeg)?.flexion?.max ?? 0,
    (right?.constraint ?? Rom.rightUpperLeg)?.flexion?.max ?? 0,
  );
  // Find the common supporting line of the folded thighs and the seat.
  // Each hull vertex contributes y + z*tan(tilt) relative to the
  // seat socket. Intersect the forward and rear bearing lines and
  // minimize the maximum error between socket and exterior height.
  let tilt = 0, gap = 0;
  if (supine) {
    const folded = solve({ skeleton, root: null, joints: joints(flex, 0, 0) });
    let rear = 0;
    const vertices: Vector[] = [];
    for (const segment of geometry.segments) {
      if (segment.bone !== "hips" && !segment.bone.endsWith("UpperLeg"))
        continue;
      const carrier = Rigid.prepareCompose(rigSite(rig, folded, segment.bone)!);
      for (const shape of segment.shapes) {
        if (shape.kind !== "hull") continue;
        const place = Rigid.preparePoint(carrier(shape.transform));
        for (const p of shape.points) {
          const v = V.subtract(place(p), seat);
          if (v.y <= 0 && v.z < 0) rear = Math.max(rear, -v.z);
          if (v.y < 0 && v.z > 0) vertices.push(v);
        }
      }
    }
    if (rear > 0) {
      const slope = vertices.reduce(
        (m, v) => Math.max(m, -v.y / (v.z + rear)),
        0,
      );
      tilt = Math.atan(slope) / Q.DEG2RAD;
      gap = rear * Math.sin(tilt * Q.DEG2RAD) / 2;
    }
  }
  const raised = Q.rotateVector(pitch(-flex - tilt), thigh);
  const drop = Q.rotateVector(pitch(-tilt), V.subtract(hip, seat)).y +
    raised.y +
    gap;
  const shin = (Math.acos(drop / Math.hypot(lower.y, lower.z)) +
    Math.atan2(-lower.z, -lower.y)) /
    Q.DEG2RAD;
  if (supine && !(shin >= 0 &&
    shin <= flex))
    return fail("The bent legs cannot place the heels at seat contact.");
  const seated = supine
    ? V.subtract(
        heel,
        V.add(
          Q.rotateVector(pitch(-tilt), hip),
          V.add(raised, Q.rotateVector(pitch(-shin), lower)),
        ),
      )
    : zero;
  const pelvis = V.add(seated, Q.rotateVector(pitch(-tilt), hips));
  const jerk = Sampling.prepareMinimumJerk();
  const bones = new Set(entered.map((joint) => joint.bone));
  if ([...bones].some((bone) => /Leg|Foot/.test(bone)))
    return fail("The legs must enter in their neutral stance.");
  const ankle = point("leftFoot");
  const shinVec = V.subtract(ankle, knee);
  const footHeel = V.subtract(heel, ankle);
  const kneeLimit = Math.min(
    (rig.skeleton.bones.find((b) => b.bone === "leftLowerLeg")?.constraint ?? Rom.leftLowerLeg)?.flexion?.max ?? 0,
    (rig.skeleton.bones.find((b) => b.bone === "rightLowerLeg")?.constraint ?? Rom.rightLowerLeg)?.flexion?.max ?? 0,
  );
  const ankleLimit = Math.min(
    (rig.skeleton.bones.find((b) => b.bone === "leftFoot")?.constraint ?? Rom.leftFoot)?.flexion?.max ?? 0,
    (rig.skeleton.bones.find((b) => b.bone === "rightFoot")?.constraint ?? Rom.rightFoot)?.flexion?.max ?? 0,
  );

  const balance = prepareSupportBalanceModel(rig);
  function comZ(position: Vector, pelvisPitch: number, pose: IAutoMovieJointPose[],
    frames = solve({ skeleton, root: null, joints: pose })): number {
    if (!balance) return 0;
    const com = balance.enclosure(
      { position, rotation: pitch(pelvisPitch) },
      frames,
    );
    return com ? com.center.z : 0;
  }
  function heelRoot(
    pelvisPitch: number,
    hipAngle: number,
    kneeAngle: number,
    ankleAngle: number,
  ): Vector {
    const thighPitch = pelvisPitch - hipAngle;
    const shinPitch = thighPitch + kneeAngle;
    const footPitch = shinPitch - ankleAngle;
    return V.subtract(
      heel,
      V.add(
        Q.rotateVector(pitch(pelvisPitch), hip),
        V.add(
          Q.rotateVector(pitch(thighPitch), thigh),
          V.add(
            Q.rotateVector(pitch(shinPitch), shinVec),
            Q.rotateVector(pitch(footPitch), footHeel),
          ),
        ),
      ),
    );
  }
  const restComZ = supine ? comZ(zero, 0, joints(0, 0, 0)) : 0;
  // With the sole flat, hip flexion is pitch + knee - ankle. Choose
  // the deepest common knee angle attainable with a horizontal thigh
  // and both heels still fixed, then balance the trunk over the feet.
  const kneeCrouch = Math.min(kneeLimit, 90 + ankleLimit);
  const shinCrouch = Math.max(0, kneeCrouch - 90);
  const crouchArmFlex = Math.min(armFlexMax, kneeCrouch - shinCrouch);
  const crouch = supine ? prepareFloorCurve((u) => {
    const k = u * kneeCrouch, s = u * shinCrouch, arm = u * crouchArmFlex;
    let lo = 0, hi = Math.max(0, flex - k + s);
    if (u === 0 || !balance) hi = 0;
    while (hi - lo > Film.FILM_REFINEMENT_ANGLE) {
      const mid = (lo + hi) / 2;
      const h = mid + k - s;
      const pose = joints(h, k, arm, { ankle: s, abd: restAbd });
      if (comZ(heelRoot(mid, h, k, s), mid, pose) < restComZ) lo = mid;
      else hi = mid;
    }
    const angle = (lo + hi) / 2;
    const abduction = clearAbduction(angle + k - s, k, arm, restAbd, armAbdMax, { ankle: s });
    return { angle, abduction, height: 0 };
  }) : undefined;
  const crouchAbd = crouch?.(1).abduction ?? restAbd;
  const solids = geometry.segments.map(({ bone, shapes }) => ({
    bone,
    bounds: shapes.map((shape) =>
      Physics.preparePhysicalShapeBoundsLowest(shape),
    ),
  }));
  function height(
    angle: number,
    pose: IAutoMovieJointPose[],
    frames = solve({
      skeleton,
      root: null,
      joints: pose,
    }),
  ): number {
    const turn = Rigid.prepareCompose({
      position: zero,
      rotation: pitch(angle),
    });
    let low = Infinity;
    for (const segment of solids) {
      const local = rigSite(rig, frames, segment.bone);
      if (!local) continue;
      const carrier = turn(local);
      for (const lowest of segment.bounds) low = Math.min(low, lowest(carrier));
    }
    return Q.rotateVector(pitch(angle), hips).y - low;
  }
  let finalAngle = sitting ? 0 : supine ? -90 : 90;
  const target = joints(
    sitting ? 90 : 0,
    0,
    sitting ? 90 : 0,
    supine ? { spine: 0, chest: 0 } : undefined,
  );
  if (destination === "sitCrossed" || destination === "sitSide") {
    // Open the knees by a hip width and stagger the shins by folding
    // the rear knee fully. In side sitting the leading knee instead
    // reaches the midline and its shin points out across the body.
    const spread = Math.atan2(Math.abs(hip.x - point("rightUpperLeg").x), V.length(thigh)) /
      Q.DEG2RAD;
    const seat = part.props.route.at(-1);
    const folded = seat?.posture === "sitSide"
      ? (seat.legs ?? "left")
      : undefined;
    for (const [i, side] of sides.entries()) {
      const outer = side === folded;
      const upper = (side === "left" ? left : right)?.constraint ??
        Rom[`${side}UpperLeg`];
      const knee = rig.skeleton.bones.find((b) => b.bone === `${side}LowerLeg`);
      const bend = (knee?.constraint ?? Rom[`${side}LowerLeg`])?.flexion?.max;
      const turn = outer
        ? upper?.twist?.min
        : (upper?.twistFlexed?.max ?? upper?.twist?.max);
      const angle = outer
        ? -Math.asin(Math.abs(hip.x) / V.length(thigh)) / Q.DEG2RAD
        : spread;
      if (
        !bend ||
        !turn ||
        !(upper?.abduction &&
        angle >= upper.abduction.min &&
        angle <= upper.abduction.max)
      )
        return fail("The folded seat requires mobile hips and knees.");
      target[i *
        4] =
        { bone: `${side}UpperLeg`, flexion: flex, abduction: angle, twist: turn };
      target[i * 4 +
        1] = { bone: `${side}LowerLeg`, flexion: outer ? 90 : !folded && i === 0 ? bend : Math.min(bend, flex),
        abduction: 0, twist: 0 };
    }
  }
  const finalBones = solve({ skeleton, root: null, joints: target });
  if (supine && !sitting && balance) {
    // A nominal right angle can balance the entire body on one vertex.
    // Find the common tangent of the headward and footward solids on
    // opposite sides of the mass centre. Box2D 8c661469c950,
    // src/distance.c:148-166 and test/test_distance.c:35-52.
    const centre = -comZ(zero, -90, target, finalBones);
    const points = geometry.segments.flatMap((seg) => {
      const link = finalBones[Index[seg.bone as Bone]];
      if (!link) return [];
      const place = Rigid.preparePoint(Rigid.bone(link));
      return seg.shapes.flatMap((shape) => {
        const core = Physics.modelSolidCore(shape);
        return core.points.map((point) => {
          const { y, z } = place(point);
          return { y: y - centre, z, radius: core.radius };
        });
      });
    });
    let low = -180, high = 0;
    while (low < finalAngle && finalAngle < high) {
      const cos = Math.cos(finalAngle * Q.DEG2RAD), sin = Math.sin(finalAngle * Q.DEG2RAD);
      let head = Infinity, feet = Infinity;
      for (const p of points) {
        const h = p.y * cos - p.z * sin - p.radius;
        if (p.y > 0) head = Math.min(head, h);
        else feet = Math.min(feet, h);
      }
      if (!Number.isFinite(head + feet))
        return fail("The resting body lacks opposing bearing surfaces.");
      if (Math.abs(head - feet) <= Film.FILM_REFINEMENT) break;
      if (head < feet) low = finalAngle;
      else high = finalAngle;
      finalAngle = (low + high) / 2;
    }
  }
  const finalHeight = height(finalAngle, target, finalBones);
  const kneeling = prone ? height(0, joints(0, 90, 0)) : 0;
  const hands = prone ? height(90, joints(90, 90, 90)) : 0;
  if (![finalHeight, kneeling, hands].every(Number.isFinite))
    return fail("The body has no finite bearing surface.");
  const first = knots[1]!, last = lateral ? knots[2]! : knots.at(-1)!;
  const endPitch = crouch?.(1).angle ?? 0;
  const endHip = endPitch + kneeCrouch - shinCrouch;
  const seatedKnee = flex + tilt - shin;
  const seatedArmFlex = supine
    ? Math.min(armFlexMax, Math.max(crouchArmFlex, Math.max(0, flex - tilt)))
    : 0;
  const seatedAbd = supine
    ? Math.max(
        crouchAbd,
        clearAbduction(flex, seatedKnee, seatedArmFlex, restAbd, armAbdMax),
      )
    : restAbd;
  // Partition the descent by joint travel. A stop at the deepest knee
  // bend separates flat-foot support from rotation about the heel.
  const bend = Math.hypot(
    endPitch,
    endHip,
    kneeCrouch,
    shinCrouch,
    crouchArmFlex,
  );
  const settle = Math.hypot(
    endPitch + tilt,
    flex - endHip,
    kneeCrouch - seatedKnee,
    shinCrouch,
    seatedArmFlex - crouchArmFlex,
  );
  const touch = knots[0]! + (first - knots[0]!) * (bend / (bend + settle));
  if (supine && !(knots[0]! < touch && touch < first))
    return fail("The descent needs a distinct knee bend before seat contact.");
  const isFoot = (bone: string) =>
    bone === "leftFoot" ||
      bone === "rightFoot" ||
      bone === "leftToes" ||
      bone === "rightToes";
  const footSolids = solids.filter((segment) => isFoot(segment.bone));
  function rollPoseWithLift(b: number, lift: number): IAutoMovieJointPose[] {
    const baseHip = flex * (1 - b);
    const hipVal = Math.min(flex, baseHip + lift);
    const kneeVal = seatedKnee * (1 - b);
    const pose = joints(hipVal, kneeVal, seatedArmFlex * (1 - b), {
      spine: 0,
      chest: 0,
      abd: restAbd + (seatedAbd - restAbd) * (1 - b),
    });
    if (sitting) for (const [i, joint] of target.entries()) {
      const from = pose[i]!;
      pose[i] = { bone: joint.bone, flexion: from.flexion! + b * joint.flexion!,
        abduction: b * joint.abduction!, twist: b * joint.twist! };
    }
    return pose;
  }
  // Solve only the extra hip rotation needed to lift the feet. The
  // parabolic clearance vanishes at both authored contacts.
  const roll = supine ? prepareFloorCurve((b) => {
    const angle = finalAngle * b - tilt * (1 - b);
    const linear = pelvis.y + b * (finalHeight - pelvis.y);
    if (!b || b === 1) return { angle: 0, height: linear };
    const rotation = pitch(angle);
    const clearance = 4 * b * (1 - b) * (FOOT_BEARING + Film.FILM_SLIP);
    function measure(lift: number) {
      const pose = rollPoseWithLift(b, lift);
      const frames = solve({ skeleton, root: null, joints: pose });
      const y = Math.max(linear, height(angle, pose, frames));
      const position = V.subtract({ x: hips.x, y, z: pelvis.z }, Q.rotateVector(rotation, hips));
      const compose = Rigid.prepareCompose({ position, rotation });
      let low = Infinity;
      for (const solid of footSolids) {
        const local = rigSite(rig, frames, solid.bone);
        if (!local) continue;
        const frame = compose(local);
        for (const lowest of solid.bounds) low = Math.min(low, lowest(frame));
      }
      return { angle: lift, height: y, low };
    }
    const base = measure(0);
    if (sitting || base.low >= clearance) return base;
    let lo = 0, hi = flex * b;
    while (hi - lo > Film.FILM_REFINEMENT_ANGLE) {
      const mid = (lo + hi) / 2;
      if (measure(mid).low < clearance) lo = mid;
      else hi = mid;
    }
    return measure(hi);
  }) : undefined;
  if (supine) {
    for (const side of sides) contacts.push({ ...base, part: `${side}Foot`, kind: "pivot",
      start: knots[0]!, end: Math.min(first, interval.end) });

    if (first <= interval.end) contacts.push({ ...base, part: "seat", kind: "seat",
      start: first, end: Math.min(last, interval.end),
      material: { bone: "hips", point: Rigid.preparePoint(placement)({
        ...V.add(Q.rotateVector(pitch(-tilt), seat), seated), y: 0 }),
        normal: { x: 0, y: 1, z: 0 }, clearance: -gap } });
  }
  if (!lateral && last <= interval.end) contacts.push({ ...base, part: sitting ? "seat" : supine ? "back" : "chest",
    kind: sitting ? "seat" : "lie",
    start: last, end: interval.end });
  function share(i: number, time: number): number {
    return jerk.share(
      Math.max(0, Math.min(1, (time - knots[i]!) / (knots[i + 1]! - knots[i]!))),
    );
  }
  function at(second: number): ITravelPose {
    if (supine && second <= first) {
      let pelvisPitch: number, hipAngle: number, kneeAngle: number, ankleAngle: number,
        armAngle: number, abd: number;
      if (second <= touch) {
        const u = jerk.share(
          Math.max(0, Math.min(1, (second - knots[0]!) / (touch - knots[0]!))),
        );
        const bend = crouch!(u);
        pelvisPitch = bend.angle;
        kneeAngle = u * kneeCrouch;
        ankleAngle = u * shinCrouch;
        hipAngle = pelvisPitch + kneeAngle - ankleAngle;
        armAngle = u * crouchArmFlex;
        abd = bend.abduction ?? restAbd;
      } else {
        const v = jerk.share(
          Math.max(0, Math.min(1, (second - touch) / (first - touch))),
        );
        pelvisPitch = endPitch + v * (-tilt - endPitch);
        hipAngle = endHip + v * (flex - endHip);
        kneeAngle = kneeCrouch + v * (seatedKnee - kneeCrouch);
        const shinPitch = pelvisPitch - hipAngle + kneeAngle;
        ankleAngle = Math.max(0, Math.min(ankleLimit, shinPitch));
        armAngle = crouchArmFlex + v * (seatedArmFlex - crouchArmFlex);
        abd = crouchAbd + (seatedAbd - crouchAbd) * v;
      }
      const position = heelRoot(pelvisPitch, hipAngle, kneeAngle, ankleAngle);
      const pose = joints(hipAngle, kneeAngle, armAngle, {
        ankle: ankleAngle,
        abd,
      });
      return {
        root: world({ position, rotation: pitch(pelvisPitch) }),
        velocity: null,
        angularVelocity: zero,
        limbs: {},
        joints: pose,
      };
    }
    const a = share(0, second), b = share(1, second), c = prone ? share(2, second) : 0;
    const angle = finalAngle * b - tilt * (a - b);
    const rotation = pitch(angle);
    const rolled = roll?.(b);
    const y = rolled
      ? rolled.height
      : hips.y + a * (kneeling - hips.y) + b * (hands - kneeling) + c * (finalHeight - hands);
    const position = V.subtract(
      { x: hips.x, y, z: pelvis.z },
      Q.rotateVector(rotation, hips),
    );
    const pose = rolled
      ? rollPoseWithLift(b, rolled.angle)
      : joints(90 * (b - c), 90 * (a - c), 90 * (b - c));
    return {
      root: world({ position, rotation }),
      velocity: null,
      angularVelocity: zero,
      limbs: {},
      joints: pose,
    };
  }
  const allKnots = supine
    ? [...new Set([knots[0]!, touch, ...knots.slice(1)])].sort((a, b) => a - b)
    : knots;
  if (lateral && last <= interval.end) {
    const back = at(last);
    const turn = prepareLongRoll(
      { ...action, row: { ...action.row, entryBase: "lying" } },
      {
        ...part,
        props: { ...part.props, start: route[1]!.time, route: [route[2]!] },
      },
      rig,
      back.root,
      back.joints,
    );
    if (!turn.success) return turn;
    return {
      success: true,
      value: {
        knots: allKnots,
        contacts: [...contacts, ...turn.value.contacts],
        footfalls: [],
        at: (second, left) =>
          second < last ? at(second) : turn.value.at(second, left),
      },
    };
  }
  return {
    success: true,
    value: { at, contacts, knots: allKnots, footfalls: [] },
  };
}
