import {
  type AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import type { IPosture } from "./IPosture";
import type { IPostureKey } from "./IPostureKey";

type Curve = ReturnType<typeof poseCurve>;
type Sample = ReturnType<Curve["at"]>;

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Join posture keys into one motion of the attitude and the joints.
 *
 * @param props.frame The frame that the keys' attitudes are measured in.
 * @param props.joints The joints on entry.
 * @param props.keys At least two, ordered by time.
 * @param props.rest The profile between two rests. The body passes through its keys when absent.
 * @returns The posture at a second, and `rates`, the degrees per second of its joints.
 */
export function preparePostures(props: {
  frame: IAutoMovieRigidTransform;
  joints: readonly IAutoMovieJointPose[];
  keys: readonly IPostureKey[];
  rest?: Sampling.IMinimumJerk;
}): {
  bones: ReadonlySet<Bone>;
  read: (second: number, left: boolean) => IPosture;
  rates: (second: number, left: boolean) => readonly IAutoMovieJointPose[];
} {
  const { frame, keys, rest } = props;
  const entry: Map<Bone, IAutoMovieJointPose> = new Map(props.joints.map((joint): [Bone, IAutoMovieJointPose] => [joint.bone, joint]));
  const bones: Set<Bone> = new Set(keys.flatMap(({ joints }: IPostureKey): Bone[] => Object.keys(joints) as Bone[]));
  function curve(value: (key: IPostureKey) => number): Curve {
    return poseCurve(keys.map((key: IPostureKey) => ({ second: key.second, value: value(key), stop: key.stop })), rest);
  }
  const yaw: Curve = curve((key: IPostureKey): number => key.yaw);
  const pitch: Curve = curve((key: IPostureKey): number => key.pitch);
  const roll: Curve = curve((key: IPostureKey): number => key.roll);
  const tracks: { bone: Bone; flexion: Curve; abduction: Curve; twist: Curve }[] = [...bones].map((bone: Bone) => {
    const prior: IAutoMovieJointPose | undefined = entry.get(bone);
    const neutral = AutoMovieHumanoidRestFrame[bone];
    function axis(name: "flexion" | "abduction" | "twist", index: 0 | 1 | 2): Curve {
      const entered: number = prior?.[name] ?? neutral?.[name]?.neutral ?? 0;
      return curve(({ joints }: IPostureKey): number => joints[bone]?.[index] ?? entered);
    }
    return { bone, flexion: axis("flexion", 0), abduction: axis("abduction", 1), twist: axis("twist", 2) };
  });
  const about: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle(Y);
  const lean: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle(X);
  const tilt: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle(Z);
  function read(second: number, left: boolean): IPosture {
    const y: Sample = yaw.at(second, left), p: Sample = pitch.at(second, left), r: Sample = roll.at(second, left);
    const turned: IAutoMovieQuaternion = Q.multiply(frame.rotation, about(y.value));
    const leant: IAutoMovieQuaternion = Q.multiply(turned, lean(p.value));
    return {
      heading: y.value, turning: y.rate,
      rotation: Q.multiply(leant, tilt(r.value)),
      spin: V.scale(V.add(V.add(Q.rotateVector(frame.rotation, { x: 0, y: y.rate, z: 0 }),
        Q.rotateVector(turned, { x: p.rate, y: 0, z: 0 })), Q.rotateVector(leant, { x: 0, y: 0, z: r.rate })), Q.DEG2RAD),
      joints: sample("value", second, left),
    };
  }
  function sample(field: keyof Sample, second: number, left: boolean): IAutoMovieJointPose[] {
    return tracks.map(({ bone, flexion, abduction, twist }): IAutoMovieJointPose => ({ bone,
      flexion: flexion.at(second, left)[field], abduction: abduction.at(second, left)[field], twist: twist.at(second, left)[field] }));
  }
  return { bones, read, rates: (second: number, left: boolean): IAutoMovieJointPose[] => sample("rate", second, left) };
}
