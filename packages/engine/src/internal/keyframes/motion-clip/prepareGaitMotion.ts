import {
  AutoMovieHumanoidBone,
  IAutoMovieGait,
  IAutoMovieGaitLimb,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../../../math/AutoMovieEngineTransform";
import { prepareGaitLimbFlexion } from "./prepareGaitLimbFlexion";
import { prepareKey } from "./prepareKey";
import { wrap01 } from "./wrap01";

function prepareGaitRoot(
  gait: IAutoMovieGait,
): (t: number) => IAutoMovieTransform | null {
  if (gait.rootBob === undefined) return (): null => null;
  const { period }: IAutoMovieGait = gait;
  const { phase, center, amplitude }: NonNullable<IAutoMovieGait["rootBob"]> =
    gait.rootBob;
  return (t: number): IAutoMovieTransform => {
    const cycle: number = wrap01(t / period + phase);
    return AutoMovieEngineTransform.of(
      {
        x: 0,
        y: center + amplitude * Math.sin(cycle * Math.PI * 2),
        z: 0,
      },
      AutoMovieEngineQuaternion.identity(),
    );
  };
}

/** One bone a gait drives: each axis by cycle time, null where none drives it. */
interface IGaitJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (t: number) => number | null;
  abduction: (t: number) => number | null;
  twist: (t: number) => number | null;
}

function prepareGaitJoints(
  limbs: readonly IAutoMovieGaitLimb[],
  period: number,
): (t: number) => IAutoMovieJointPose[] {
  // A limb's bone resolves to its joint where the limb enters.
  const joints: IGaitJoint[] = [];
  for (const limb of limbs) {
    let joint: IGaitJoint | undefined = joints.find(
      (candidate: IGaitJoint): boolean => candidate.bone === limb.bone,
    );
    if (joint === undefined) {
      joint = {
        bone: limb.bone,
        flexion: (): null => null,
        abduction: (): null => null,
        twist: (): null => null,
      };
      joints.push(joint);
    }
    const angle: (t: number) => number =
      prepareGaitLimbFlexion(limb, period);
    if (limb.axis === "abduction") joint.abduction = angle;
    else if (limb.axis === "twist") joint.twist = angle;
    else joint.flexion = angle;
  }
  return (t: number): IAutoMovieJointPose[] =>
    joints.map(
      (joint: IGaitJoint): IAutoMovieJointPose => ({
        bone: joint.bone,
        flexion: joint.flexion(t),
        abduction: joint.abduction(t),
        twist: joint.twist(t),
      }),
    );
}

function assertUniqueGaitAxes(limbs: readonly IAutoMovieGaitLimb[]): void {
  for (let i: number = 0; i < limbs.length; ++i) {
    const limb: IAutoMovieGaitLimb = limbs[i]!;
    const axis: NonNullable<IAutoMovieGaitLimb["axis"]> =
      limb.axis ?? "flexion";
    for (let k: number = 0; k < i; ++k)
      if (
        limbs[k]!.bone === limb.bone &&
        (limbs[k]!.axis ?? "flexion") === axis
      )
        throw new Error(`duplicate gait row for ${limb.bone}.${axis}`);
  }
}

/**
 * Prepare the bake of one declarative gait cycle into samples+1 evenly timed
 * clinical poses, including a closing copy of cycle phase, by the clip's id
 * and the seconds into the cycle it starts at. gaitCycle records the wrapped
 * seed, and rig-specific ROM validation remains the consumer's responsibility.
 */
export function prepareGaitMotion(
  skeleton: string,
  gait: IAutoMovieGait,
  samples: number,
): (id: string, phase?: number) => IAutoMovieMotion {
  const { period, limbs }: IAutoMovieGait = gait;
  if (samples < 1) throw new Error("gait samples must be a positive integer");
  if (period <= 0) throw new Error("gait period must be positive");
  assertUniqueGaitAxes(limbs);
  const root: (t: number) => IAutoMovieTransform | null =
    prepareGaitRoot(gait);
  const joints: (t: number) => IAutoMovieJointPose[] = prepareGaitJoints(
    limbs,
    period,
  );
  const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
    prepareKey("linear");
  return (id: string, phase: number = 0): IAutoMovieMotion => {
    const phaseAt: number = AutoMovieEngineMath.positiveModulo(phase, period);
    const keyframes: IAutoMovieKeyframe[] = [];
    for (let i: number = 0; i <= samples; ++i) {
      const time: number = (i / samples) * period;
      const cycle: number = AutoMovieEngineMath.addPositiveModulo(
        phaseAt,
        time,
        period,
      );
      keyframes.push(
        key(time, { skeleton, root: root(cycle), joints: joints(cycle) }),
      );
    }
    return {
      id,
      skeleton,
      duration: period,
      loop: "repeat",
      keyframes,
      // The bake IS one cycle; a phase-seeded bake starts mid-stride, so its
      // local t = 0 sits at `phase` within the cycle: phase(t) = (phase + t) %
      // period, and the NEXT beat's end-state records the true stride position.
      gaitCycle: { period, phaseAt },
    };
  };
}
