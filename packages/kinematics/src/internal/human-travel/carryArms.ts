import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryUnitStepOperations as Unit,
} from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";

const UPPERS = ["leftUpperArm", "rightUpperArm"] as const;

/**
 * Add the declared carriage of the arms under the swing of a gait.
 *
 * The carriage grows over the first step and goes with the last one, as the rest of
 * a styled gait does. The swing goes about it, so a gait may keep its own swing.
 *
 * @returns The same track where the gait declares no carriage.
 */
export function carryArms(
  clock: ITravelClock, rig: IRig, track: ITravelTrack,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  const { arms, footfalls, seconds } = clock;
  if (
    !arms ||
    !footfalls.length ||
    (arms.flexion === undefined &&
    arms.abduction === undefined)
  )
    return { success: true, value: track };
  const { flexion = 0 } = arms;
  const abduction: number | undefined = arms.abduction === undefined
    ? undefined
    : arms.abduction + (clock.elbows ?? 0);
  const swing: number = Math.max(
    arms.shoulder,
    clock.duty ? (clock.armSwing ?? 0) * 15 : 0,
  );
  for (const upper of UPPERS) {
    const bone = rig.skeleton?.bones.find(
      (item): boolean => item.bone === upper,
    );
    const range = bone && Rom.readJointRomConstraint(upper, bone.constraint);
    if (
      range?.flexion &&
      !(range.flexion.min <= flexion - swing &&
      flexion + swing <= range.flexion.max)
    )
      return motionFailure("motion.travel", "range", flexion,
        "a swing between " + range.flexion.min + " and " + range.flexion.max + " degrees",
        "The shoulder cannot swing about the declared flexion.", ["props", "gait", "arms", "flexion"]);
    if (
      range?.abduction &&
      abduction !== undefined &&
      !(range.abduction.min <= abduction &&
      abduction <= range.abduction.max)
    )
      return motionFailure("motion.travel", "range", abduction,
        "an abduction between " + range.abduction.min + " and " + range.abduction.max + " degrees",
        "The shoulder cannot hold the declared abduction.", ["props", "gait", "arms", "abduction"]);
  }
  const opened: number = footfalls[0]!.time, closing: number = footfalls.at(
    -1,
  )!.leave;
  function share(t: number): number {
    if (t < opened) return Unit.smoothstep(Math3.clamp(t / opened, 0, 1));
    return t > closing
      ? 1 - Unit.smoothstep(Math3.clamp((t - closing) / (seconds - closing), 0, 1))
      : 1;
  }
  return {
    success: true,
    value: {
      footfalls: track.footfalls,
      at(elapsed: number): ITravelPose {
        const pose: ITravelPose = track.at(elapsed);
        const carried: number = share(elapsed);
        const joints: Joint[] = pose.joints.filter(
          ({ bone }): boolean => bone !== "leftUpperArm" && bone !== "rightUpperArm",
        );
        for (const bone of UPPERS) {
          const swung: Joint | undefined = pose.joints.find(
            (joint): boolean => joint.bone === bone,
          );
          joints.push({
            bone,
            flexion: (swung?.flexion ?? 0) + flexion * carried,
            abduction: abduction ?? swung?.abduction ?? null,
            twist: swung?.twist ?? null,
          });
        }
        return {
          ...pose,
          joints,
          ...(abduction === undefined ? {} : { carried }),
        };
      },
    },
  };
}
