import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import { saddleSocket } from "./saddleSocket";

/** Intersect both wrist reach spheres with the sagittal shoulder circles.
 * Solve in the seat frame at closure. The shoulder arc reserves equal
 * angular room for elbow flexion and additional forward trunk rotation. */
export function prepareHandlebars(
  context: ICustodyAction,
  parts: IHumanAction["parts"],
) {
  const { row, rigs, props, times } = context;
  const ride = parts.find((p) => p.type === "ride")?.props;
  const site = ride?.site;
  if (!ride?.feet || !site?.entity || site.type !== "site" || ride.transfer ||
    (ride.posture !== "seat" && ride.posture !== "astride")) return;
  const id = site.entity;
  const carrier = rigs.get(id);
  const drive = props.drives?.has(id) ? props.drives : undefined;
  const working = carrier?.affordances?.some(
    (a) => a.id === site.site && a.kind === "seat" && a.workingSeat,
  );
  const depth = drive || working
    ? undefined
    : carrier?.saddleDepths?.get(site.site);
  const rig = rigs.get(row.performer);
  if (
    (!drive &&
    !working &&
    !depth) ||
    !rig?.human ||
    !rig.resolve ||
    !rig.skeleton
  )
    return;
  const hands = parts.filter(
    (p) => p.type === "gripOn" && p.props.target.entity === id,
  );
  if (hands.length !== 2) return;
  const left = hands.find(
    (p) => p.type === "gripOn" && p.props.side === "left",
  );
  const right = hands.find(
    (p) => p.type === "gripOn" && p.props.side === "right",
  );
  if (left?.type !== "gripOn" || right?.type !== "gripOn" ||
    left.props.time !== right.props.time || left.props.start || right.props.start) return;
  const close = times.get(left.props.time);
  if (close === undefined || close <= row.entry) return;
  const instant: Reader.IInstant = { filmSecond: close };
  const owner = context.base(row.performer, instant);
  const bones = owner?.bones;
  const at = (name: string) => drive
    ? drive.station(id, name)?.(instant)?.root
    : props.carrier?.(id, name, instant);
  const station = at(site.site);
  if (!bones || !owner || !station) return;
  const seat = saddleSocket(rig, bones, depth);
  const pivot = bones[Index.spine]?.worldPosition;
  if (!seat || !pivot) return;
  // Preserve the actual entered seat offset when a working surface moves
  // during closure. Pinocchio b4a22836a550 frames.hxx:29-34, unittest/frames.cpp:79-88.
  const entry = { filmSecond: row.entry, side: "left" } as const;
  const initial = working && props.carrier?.(id, site.site, entry);
  const entered = working && context.base(row.performer, entry);
  if (working && (!initial || !entered)) return;
  const root = initial && entered
    ? Rigid.prepareCompose(station)(
        Rigid.prepareRelative(initial)(entered.root),
      )
    : {
        position: V.subtract(
          station.position,
          Q.rotateVector(owner.root.rotation, seat.position),
        ),
        rotation: owner.root.rotation,
      };
  const local = Rigid.preparePoint(Rigid.inverse(root));
  const limits = (bone: "spine" | "neck" | "head") =>
    (rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ??
      AutoMovieHumanDefaultHumanoidRom[bone])?.flexion;
  const base = owner.motion?.pose ??
    { skeleton: rig.skeleton.id, joints: [], root: null };
  const initialJoint = (bone: "spine" | "neck" | "head") =>
    base.joints.find((joint) => joint.bone === bone) ??
      { bone, flexion: 0, abduction: 0, twist: 0 };
  const spine = initialJoint("spine"), neck = initialJoint("neck"), head = initialJoint("head");
  // The measured shoulder already includes the seated flexion. Solve an
  // increment from there and reserve the remaining neck and head extension.
  let minimum = 0;
  let maximum = Math.min(
    (limits("spine")?.max ?? 0) - (spine.flexion ?? 0),
    2 * ((neck.flexion ?? 0) - (limits("neck")?.min ?? 0)),
    2 * ((head.flexion ?? 0) - (limits("head")?.min ?? 0)),
  );
  const wraps = new Map<string, ReturnType<typeof overhand>>();
  for (const { props: { target, side } } of [left, right]) {
    const shoulder = bones[Index[side === "left"
      ? "leftUpperArm"
      : "rightUpperArm"]]?.worldPosition;
    const elbow = bones[Index[side === "left"
      ? "leftLowerArm"
      : "rightLowerArm"]]?.worldPosition;
    const hand = bones[Index[side === "left"
      ? "leftHand"
      : "rightHand"]]?.worldPosition;
    const grip = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
    const bar = target.type === "site" &&
      (drive ||
      working ||
      carrier?.roundHandles?.has(target.site)) &&
      at(target.site);
    if (!bar || !shoulder || !elbow || !hand || !grip) return;
    // A driven station supplies the grip frame itself. A round carrier
    // handle supplies an axis about which the palm can roll.
    let wrap = drive ? Q.inverse(grip.frame.rotation) : overhand(side);
    if (
      working &&
      !drive &&
      target.type === "site" &&
      carrier?.roundHandles?.has(target.site)
    ) {
      // A round loom fixes its transverse axis but allows roll. Rotate
      // the wrist offset towards the shoulder in the normal plane of
      // that axis, minimising the squared reach at entry.
      const offset = Q.rotateVector(wrap, grip.frame.position);
      const toward = Rigid.prepareLocalPoint(bar)(
        Rigid.preparePoint(root)(shoulder),
      );
      const sine = offset.z * toward.y - offset.y * toward.z;
      const cosine = -(offset.y * toward.y + offset.z * toward.z);
      if (sine || cosine) wrap = Q.multiply(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
        Math.atan2(sine, cosine) / Q.DEG2RAD), wrap);
    }
    wraps.set(side, wrap);
    const orientation = Q.multiply(bar.rotation, wrap);
    const wrist = local(
      V.subtract(bar.position, Q.rotateVector(orientation, grip.frame.position)),
    );
    const p = V.subtract(shoulder, pivot), t = V.subtract(wrist, pivot);
    const reach = V.distance(shoulder, elbow) + V.distance(elbow, hand);
    const a = Math.hypot(p.y, p.z), b = Math.hypot(t.y, t.z);
    if (!(a > 0 && b > 0)) return;
    const dx = p.x - t.x;
    const cosine = (a * a + b * b + dx * dx - reach * reach) / (2 * a * b);
    if (cosine > 1) return;
    const angle = (Math.atan2(t.z, t.y) - Math.atan2(p.z, p.y)) / Q.DEG2RAD;
    minimum =
      Math.max(minimum, angle - Math.acos(Math.max(-1, cosine)) / Q.DEG2RAD);
    maximum = Math.min(maximum, angle);
  }
  if (minimum > maximum) return;
  const lean = minimum === 0 ? 0 : (minimum + maximum) / 2;
  const joints = (share: number): IAutoMovieJointPose[] => [
    { ...spine, flexion: (spine.flexion ?? 0) + lean * share },
    { ...neck, flexion: (neck.flexion ?? 0) - lean * share / 2 },
    { ...head, flexion: (head.flexion ?? 0) - lean * share / 2 },
  ];
  const closed = joints(1);
  const pose = {
    ...base,
    joints: [
      ...base.joints.filter((j) => !closed.some((k) => k.bone === j.bone)),
      ...closed,
    ],
  };
  const seated = {
    ...owner,
    root,
    motion: { pose, expression: owner.motion?.expression ?? null },
    bones: rig.resolve(pose),
  };
  const rest = Sampling.prepareMinimumJerk();
  return {
    id,
    seated,
    overhand: (side: "left" | "right") => wraps.get(side)!,
    at(second: number) {
      return second >= close
        ? closed
        : joints(rest.share((second - row.entry) / (close - row.entry)));
    },
  };
}

function overhand(side: "left" | "right") {
  return Q.multiply(
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(side === "left" ? 90 : -90),
    Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-90),
  );
}
