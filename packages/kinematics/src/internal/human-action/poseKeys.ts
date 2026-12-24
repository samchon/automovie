import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieMotionHumanChannel as Channel,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "./IHumanAction";
import { poseCurve } from "./poseCurve";

function channel(bone: Bone): Channel {
  if (
    bone === "head" ||
    bone === "neck" ||
    bone === "jaw" ||
    bone.endsWith("Eye")
  )
    return "head";
  if (
    bone.endsWith("Shoulder") ||
    (!bone.startsWith("left") &&
    !bone.startsWith("right"))
  )
    return "trunk";
  const side = bone.startsWith("left") ? "left" : "right";
  if (/Leg|Foot|Toes/.test(bone))
    return side === "left" ? "leftLeg" : "rightLeg";
  if (/Arm|Hand/.test(bone)) return side === "left" ? "leftArm" : "rightArm";
  return side === "left" ? "leftHand" : "rightHand";
}

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });

export function poseKeys(
  row: Pick<Reader.IAction, "instants">,
  props: Extract<IHumanAction.Part, { type: "poseKeys" }>["props"],
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  bones: Iterable<Bone>,
  rest?: Sampling.IMinimumJerk,
) {
  const { keys, channels } = props;
  const timeline = new Map(row.instants.map((a) => [a.name, a.filmSecond]));
  const times = keys.map((key) => timeline.get(key.time) ?? NaN);
  if (keys.length < 2 || times.some((time, i) => !Number.isFinite(time) || (i > 0 && time <= times[i - 1]!)) ||
      (props.frame &&
        typeof props.frame !== "string") || props.support || props.pivot ||
      keys.some((key) => key.lying || key.lift || key.posture.rotation || key.posture.digits ||
        Object.keys(key.posture.limbs).length)) return null;
  const relative = props.frame === "entry";
  const writes = (part: Channel) => !channels || channels.includes(part);
  const local = Rigid.prepareCompose(root);
  function component(axis: "x" | "y" | "z") {
    return poseCurve(
      keys.map((key, index) => ({
        second: times[index]!,
        value: key.posture.root[axis],
        stop: key.stop,
        velocity: key.velocity?.[axis],
        after: key.after?.[axis],
      })),
      rest,
    );
  }
  function angle(field: "yaw" | "pitch" | "roll") {
    return poseCurve(
      keys.map((key, index) => ({
        second: times[index]!,
        value: key.posture[field],
        stop: key.stop,
      })),
      rest,
    );
  }
  const x = component("x"), y = component("y"), z = component("z");
  const heading = angle("yaw"), tip = angle("pitch"), bank = angle("roll");
  const entry = new Map(joints.map((joint) => [joint.bone, joint]));
  type Curve = ReturnType<typeof poseCurve>;
  const tracks: { bone: Bone; a: Curve; b: Curve; c: Curve }[] = [];
  const rates = new Map<Bone, number>();
  for (const bone of bones) {
    if (
      !writes(channel(bone)) ||
      !keys.some(({ posture }) => posture.joints[bone])
    )
      continue;
    const initial = relative ? entry.get(bone) : undefined;
    function axis(n: 0 | 1 | 2, fallback: number | null | undefined) {
      return poseCurve(
        keys.map(({ posture, stop }, i) => ({
          second: times[i]!,
          value: posture.joints[bone]?.[n] ?? fallback ?? 0,
          stop,
        })),
        rest,
      );
    }
    const a = axis(0, initial?.flexion), b = axis(1, initial?.abduction), c = axis(2, initial?.twist);
    tracks.push({ bone, a, b, c });
    rates.set(bone, (a.speed + b.speed + c.speed) * Q.DEG2RAD);
  }
  /** Incoming or outgoing authored joint rates in degrees per second. */
  function jointRates(
    second: number,
    left: boolean,
  ): readonly IAutoMovieJointPose[] {
    return tracks.map(({ bone, a, b, c }) => ({
      bone,
      flexion: a.at(second, left).rate,
      abduction: b.at(second, left).rate,
      twist: c.at(second, left).rate,
    }));
  }
  function read(second: number, left: boolean) {
    const joints = tracks.map(({ bone, a, b, c }) => ({
      bone,
      flexion: a.at(second, left).value,
      abduction: b.at(second, left).value,
      twist: c.at(second, left).value,
    }));
    if (!writes("root")) return { joints, frame: null };
    const px = x.at(second, left), py = y.at(second, left), pz = z.at(second, left);
    const h = heading.at(second, left);
    const p = tip.at(second, left);
    const r = bank.at(second, left);
    const turn = yaw(h.value);
    const tilted = Q.multiply(turn, pitch(p.value));
    const frame = {
      position: { x: px.value, y: py.value, z: pz.value },
      rotation: writes("trunk") ? Q.multiply(tilted, roll(r.value)) : turn,
    };
    const rotate = (value: typeof frame.position) => relative
      ? Q.rotateVector(root.rotation, value)
      : value;
    let spin = { x: 0, y: h.rate, z: 0 };
    if (writes("trunk")) spin = V.add(spin, V.add(Q.rotateVector(turn, { x: p.rate, y: 0, z: 0 }),
      Q.rotateVector(tilted, { x: 0, y: 0, z: r.rate })));
    return {
      joints,
      frame: relative ? local(frame) : frame,
      velocity: rotate({ x: px.rate, y: py.rate, z: pz.rate }),
      angularVelocity: rotate(V.scale(spin, Q.DEG2RAD)),
    };
  }
  function directTurn(): boolean {
    if (!writes("root") || !writes("trunk")) return true;
    if (tip.extent > 45) return false;
    const angles = [heading, tip, bank];
    let previous = -1;
    let changed = false;
    for (let i = 1; i < times.length; i++) {
      const start = times[i - 1]!;
      const end = times[i]!;
      let axis = -1;
      for (const [index, curve] of angles.entries()) {
        const a = curve.at(start, false);
        const b = curve.at(end, true);
        if (!a.value && !b.value && !a.rate && !b.rate) continue;
        if (axis !== -1) return false;
        axis = index;
      }
      if (axis === -1) continue;
      if (previous !== -1 && previous !== axis) {
        if (changed || angles.some((curve) => curve.at(start, true).rate ||
          curve.at(start, false).rate || curve.at(start, false).value)) return false;
        changed = true;
      }
      previous = axis;
    }
    return true;
  }
  const first = keys[0]!.posture;
  const neutral = !first.root.x && !first.root.y && !first.root.z && !first.yaw &&
    (!writes("trunk") || (!first.pitch && !first.roll));
  return {
    times,
    rates,
    read,
    jointRates,
    directTurn,
    relative,
    neutral,
    start: times[0]!,
    end: times[times.length - 1]!,
    speed: writes("root") ? Math.hypot(x.speed, y.speed, z.speed) : 0,
    spin: writes("root")
      ? (heading.speed + (writes("trunk") ? tip.speed + bank.speed : 0)) * Q.DEG2RAD
      : 0,
  };
}
