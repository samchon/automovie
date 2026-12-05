import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  type IAutoMoviePoseJointCodec,
  type IAutoMoviePoseState,
  type IAutoMovieQuaternion,
  type IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../../../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { readRotationVectorExponential } from "../../rotation/readRotationVectorExponential";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { Angles } from "./Angles";
import type { IPosed } from "./IPosed";
import { NEUTRAL } from "./NEUTRAL";
import { posed } from "./posed";
import { prepareDecay } from "./prepareDecay";
import { prepareInertialValue } from "./prepareInertialValue";
import { samplePoseVelocityRotationVector } from "./samplePoseVelocityRotationVector";

/**
 * Prepare the decay of a hinge's angle offsets, per angle.
 */
function prepareHinged(
  x: Angles,
  v: Angles,
  duration: number,
  through: boolean,
): (t: number) => Angles {
  const flexion: (t: number) => number = prepareInertialValue(
    x[0],
    v[0],
    duration,
    through,
  );
  const abduction: (t: number) => number = prepareInertialValue(
    x[1],
    v[1],
    duration,
    through,
  );
  const twist: (t: number) => number = prepareInertialValue(
    x[2],
    v[2],
    duration,
    through,
  );
  return (t: number): Angles => [flexion(t), abduction(t), twist(t)];
}

/**
 * Prepare the decayed rotation-vector exponential, including the original
 * near-zero branch.
 */
function prepareDecayedOffset(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  through: boolean,
): (t: number) => IAutoMovieQuaternion | null {
  const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
    x,
    v,
    duration,
    through,
  );
  return (t: number): IAutoMovieQuaternion | null => {
    const turn: IAutoMovieVector3 = decay(t);
    const angle: number = Math.hypot(turn.x, turn.y, turn.z);
    return angle < 1e-12 ? null : readRotationVectorExponential(turn, angle);
  };
}

/**
 * Prepare the inertialized transition between two poses: the target motion
 * plays from the cut, and the source's offset from it decays to zero.
 *
 * At the cut the displayed pose was the source; from then on it is the target
 * plus an offset. Every rotation's offset `q_s q_t^-1` (each joint's
 * articulation and the root's rotation) decays as its rotation vector, per
 * axis, with the angular velocity offset, by {@link prepareInertializeOffset}
 * (Bollo, GDC 2018), and is applied before the target rotation; the root
 * translation decays per axis the same way. Each is therefore continuous in
 * value and
 * velocity at the cut, reaches the target exactly at its own clamped decay
 * time and never overshoots it.
 *
 * A ball joint is blended as a rotation, never per clinical angle: its
 * `[flexion, abduction, twist]` is an Euler chart, and at the chart's gimbal
 * nearly equal rotations have far apart triples, whose per-angle blend swings
 * the bone through poses neither side holds. The blended rotation is lowered
 * to angles through the rig
 * ({@link AutoMovieEngineKinematics.preparePoseJointCodec}), in the chart its range
 * of motion admits best. A joint with no offset left returns the target's own
 * angles untouched.
 *
 * A hinge or a two-axis joint (`IAutoMoviePoseJointCodec.ICodec.ball` false)
 * is blended per angle instead, each angle's offset decayed with its rate
 * offset: the rotations its angles span are a lower-dimensional set, and an
 * offset rotation applied to one of them leaves that set, which the lowering
 * would answer with motion on an axis the joint does not have. Its angles
 * have no gimbal inside their range, so the per-angle blend is the faithful
 * one.
 *
 * The result is a pure function of the elapsed time and the target pose at
 * that time, so a caller can evaluate it on any grid. Contact corrections
 * (foot planting, grips) belong after it: an inertialized planted foot would
 * slide in world space (Holden, Dead Blending, 2023).
 *
 * @param source The displayed pose and its velocity at the cut.
 * @param target The target's pose and velocity at the cut.
 * @param duration Requested decay time, seconds; positive.
 * @param through Whether an offset heading to its target faster than the
 *   decay absorbs passes through it and returns, as
 *   `prepareInertializeOffset` bounds, instead of stopping short of it within
 *   milliseconds: the "never overshoots" above is then given up for a bounded
 *   acceleration at the cut.
 * @param codec The codec of the rig the joints' angles are read through, the
 *   one both states' `spins` were sampled with.
 * @returns The reader of the seconds since the cut and the target pose at
 *   them: the displayed pose.
 */
export function prepareInertializePose(
  source: IAutoMoviePoseState,
  target: IAutoMoviePoseState,
  duration: number,
  through: boolean,
  codec: IAutoMoviePoseJointCodec.ICodec,
): (t: number, pose: IAutoMoviePose) => IAutoMoviePose {
  const left: IPosed = posed(source.pose);
  const entered: IPosed = posed(target.pose);
  const offsets: (
    | ((t: number) => IAutoMovieQuaternion | null)
    | undefined
  )[] = [];
  // Angle offsets and their rates, for the joints that are not ball joints.
  const hinged: (((t: number) => Angles) | undefined)[] = [];
  const turned: AutoMovieHumanoidBone[] = [];
  const bent: AutoMovieHumanoidBone[] = [];
  for (const joint of [...source.pose.joints, ...target.pose.joints]) {
    const index: number = AutoMovieEngineBoneIndex[joint.bone];
    if (offsets[index] !== undefined || hinged[index] !== undefined) continue;
    const s: Angles = left.angles[index] ?? NEUTRAL;
    const e: Angles = entered.angles[index] ?? NEUTRAL;
    if (!codec.ball(index)) {
      const rs: Angles = source.velocity.joints[index] ?? NEUTRAL;
      const re: Angles = target.velocity.joints[index] ?? NEUTRAL;
      const x: Angles = [s[0] - e[0], s[1] - e[1], s[2] - e[2]];
      const v: Angles = [rs[0] - re[0], rs[1] - re[1], rs[2] - re[2]];
      if (
        x[0] !== 0 ||
        x[1] !== 0 ||
        x[2] !== 0 ||
        v[0] !== 0 ||
        v[1] !== 0 ||
        v[2] !== 0
      ) {
        hinged[index] = prepareHinged(x, v, duration, through);
        bent.push(joint.bone);
      }
      continue;
    }
    const vs: IAutoMovieVector3 = source.velocity.spins[index] ?? ZERO;
    const ve: IAutoMovieVector3 = target.velocity.spins[index] ?? ZERO;
    const same: boolean = s[0] === e[0] && s[1] === e[1] && s[2] === e[2];
    const x: IAutoMovieVector3 = same
      ? ZERO
      : samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(
            codec.rotation(index, s),
            AutoMovieEngineQuaternion.inverse(codec.rotation(index, e)),
          ),
        );
    const v: IAutoMovieVector3 = {
      x: vs.x - ve.x,
      y: vs.y - ve.y,
      z: vs.z - ve.z,
    };
    if (same && v.x === 0 && v.y === 0 && v.z === 0) continue;
    offsets[index] = prepareDecayedOffset(x, v, duration, through);
    turned.push(joint.bone);
  }
  const eased: AutoMovieHumanoidBone[] = [...turned, ...bent];
  const rootTranslation: (t: number) => IAutoMovieVector3 = prepareDecay(
    AutoMovieEngineVector3.subtract(
      source.pose.root?.translation ?? ZERO,
      target.pose.root?.translation ?? ZERO,
    ),
    AutoMovieEngineVector3.subtract(
      source.velocity.linear,
      target.velocity.linear,
    ),
    duration,
    through,
  );
  const rootOffset: (t: number) => IAutoMovieQuaternion | null =
    prepareDecayedOffset(
      samplePoseVelocityRotationVector(
        AutoMovieEngineQuaternion.multiply(
          source.pose.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
          AutoMovieEngineQuaternion.inverse(
            target.pose.root?.rotation ??
              AutoMovieEngineQuaternion.identity(),
          ),
        ),
      ),
      {
        x: source.velocity.angular.x - target.velocity.angular.x,
        y: source.velocity.angular.y - target.velocity.angular.y,
        z: source.velocity.angular.z - target.velocity.angular.z,
      },
      duration,
      through,
    );
  // One joint shown: its target angles and what is left of its offset.
  const shown: ((base: Angles, t: number) => Angles)[] =
    AutoMovieEngineBoneNames.map(
      (
        _: AutoMovieHumanoidBone,
        index: number,
      ): ((base: Angles, t: number) => Angles) => {
        const h: ((t: number) => Angles) | undefined = hinged[index];
        if (h !== undefined)
          return (base: Angles, t: number): Angles => {
            const angles: Angles = h(t);
            return [
              base[0] + angles[0],
              base[1] + angles[1],
              base[2] + angles[2],
            ];
          };
        const o: ((t: number) => IAutoMovieQuaternion | null) | undefined =
          offsets[index];
        if (o === undefined) return (base: Angles): Angles => base;
        return (base: Angles, t: number): Angles => {
          const offset: IAutoMovieQuaternion | null = o(t);
          return offset === null
            ? base
            : codec.angles(
                index,
                AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(
                    offset,
                    codec.rotation(index, base),
                  ),
                ),
              );
        };
      },
    );
  return (t: number, pose: IAutoMoviePose): IAutoMoviePose => {
    const { order, angles }: IPosed = posed(pose);
    const joints: IAutoMovieJointPose[] = [
      ...order.map(
        (index: number): AutoMovieHumanoidBone =>
          AutoMovieEngineBoneNames[index]!,
      ),
      ...eased.filter(
        (bone: AutoMovieHumanoidBone): boolean =>
          angles[AutoMovieEngineBoneIndex[bone]] === undefined,
      ),
    ].map((bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
      const index: number = AutoMovieEngineBoneIndex[bone];
      const joint: Angles = shown[index]!(angles[index] ?? NEUTRAL, t);
      return {
        bone,
        flexion: joint[0],
        abduction: joint[1],
        twist: joint[2],
      };
    });
    return {
      skeleton: pose.skeleton,
      root: {
        translation: AutoMovieEngineVector3.add(
          pose.root?.translation ?? ZERO,
          rootTranslation(t),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            rootOffset(t) ?? AutoMovieEngineQuaternion.identity(),
            pose.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
          ),
        ),
        scale: pose.root?.scale ?? { x: 1, y: 1, z: 1 },
      },
      joints,
    };
  };
}
