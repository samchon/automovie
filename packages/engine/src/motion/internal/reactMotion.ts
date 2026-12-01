import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  type IAutoMovieRecoilPush,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/*
 * Bake a three-stop rest/flinch/rest reaction over positive seconds, using the
 * impact recoil clamped to the supplied rig. Peak defaults to min(0.16,
 * duration*0.4); neutral axes stay null even when a custom ROM excludes numeric
 * zero.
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
  const flinch: IAutoMoviePose = AutoMovieEnginePhysics.impactRecoil(push, chain, skeleton);
  function key(
    time: number,
    pose: IAutoMoviePose,
    easing: IAutoMovieKeyframe["easing"],
  ): IAutoMovieKeyframe {
    return {
      time,
      pose,
      expression: null,
      easing,
      bezier: null,
    };
  }
  return {
    id,
    skeleton: skeleton.id,
    duration,
    loop: false,
    keyframes: [
      key(0, rest, "easeOut"),
      key(peak, flinch, "easeOut"),
      key(duration, rest, "easeInOut"),
    ],
  };
}
