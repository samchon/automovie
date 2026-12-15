import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  type IAutoMovieRecoilPush,
  type IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieCorePhysics } from "../../../physics/dynamics/AutoMovieCorePhysics";
import { prepareKey } from "./prepareKey";

/**
 * Bake a three-stop rest/flinch/rest reaction over positive seconds, using
 * the impact recoil clamped to the supplied rig. Peak defaults to min(0.16,
 * duration*0.4); neutral axes stay null even when a custom ROM excludes
 * numeric zero.
 */
export function reactMotion(
  id: string,
  skeleton: IAutoMovieSkeleton,
  push: IAutoMovieRecoilPush,
  chain: AutoMovieHumanoidBone[],
  duration: number,
  // The default peak scales down for a quick flinch: a fixed 0.16 s would
  // reject every legitimate sub-0.16 s duration outright (peak >= duration),
  // while durations >= 0.4 s keep the exact 0.16 s snap.
  peak: number = Math.min(0.16, duration * 0.4),
): IAutoMovieMotion {
  if (duration <= 0) throw new Error("react duration must be positive");
  if (peak <= 0) throw new Error("react peak must be positive");
  if (peak >= duration)
    throw new Error("react peak must be before react duration");

  const neutral: IAutoMovieJointPose[] = chain.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => ({
      bone,
      flexion: null,
      abduction: null,
      twist: null,
    }),
  );
  const rest: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: neutral,
  };
  const flinch: IAutoMoviePose = AutoMovieCorePhysics.prepareImpactRecoil(
    chain,
    skeleton,
  )(push);
  const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
    prepareKey("easeOut");
  return {
    id,
    skeleton: skeleton.id,
    duration,
    loop: "none",
    keyframes: [
      key(0, rest),
      key(peak, flinch),
      prepareKey("easeInOut")(duration, rest),
    ],
  };
}
