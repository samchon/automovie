import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTurnHumanPosture,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { prepareLayPreparedRoot } from "../prepared-track-sampling/prepareLayPreparedRoot";
import { prepareReadPreparedWeight } from "../prepared-track-sampling/prepareReadPreparedWeight";

/** Read an independent base root without evaluating the hands the prop drives. */
export function prepareHumanDrivenBasePosture({
  context,
  motion,
}: Pick<IAutoMovieMotionHumanSegment, "context" | "motion">):
  | ((t: number) => IAutoMovieMotionHumanPosture)
  | undefined {
  if (context.carrier !== undefined || motion.overlay === true)
    return undefined;

  const basePostures: IAutoMovieMotionHumanPreparedPosture[] = [];
  const overLayers: (
    | IAutoMovieMotionHumanPreparedRoot
    | IAutoMovieMotionHumanPreparedPosture
  )[] = [];
  for (const track of motion.tracks) {
    if (track.type === "posture") {
      if (!track.channels.includes("root")) continue;
      if (track.follows !== undefined && track.follows.length > 0)
        return undefined;
      if (track.over) overLayers.push(track);
      else basePostures.push(track);
      continue;
    }
    if (track.type !== "root") continue;
    if (track.input !== undefined || track.source !== undefined)
      return undefined;
    overLayers.push(track);
  }

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const pose = context.entry.pose.root;
  const initial: IAutoMovieMotionHumanPosture =
    pose === null
      ? entry
      : {
          root: pose.translation,
          ...humanPostureHeadingAngles(pose.rotation),
          joints: {},
          limbs: {},
        };
  const read = [...basePostures, ...overLayers].map((track) => {
    const start: number = track.start;
    const end: number = track.end >= motion.end - 1e-9 ? Infinity : track.end;
    if (track.type === "root") {
      const lay = prepareLayPreparedRoot(track);
      return {
        start,
        end,
        lay: (
          t: number,
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPosture =>
          lay(t, [], posture),
      };
    }
    const weightAt: (t: number) => number = prepareReadPreparedWeight(track);
    const readPosture: (t: number) => IAutoMovieMotionHumanPosture =
      track.prepareRead?.(["root"]) ?? track.read;
    return {
      start,
      end,
      lay: (
        t: number,
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => {
        const sampled: IAutoMovieMotionHumanPosture = readPosture(t);
        const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
          turnHumanPosture(sampled);
        const weight: number = weightAt(t);
        const heading: Pick<
          IAutoMovieMotionHumanPosture,
          "yaw" | "pitch" | "roll"
        > =
          weight !== 1
            ? humanPostureHeadingAngles(
                AutoMovieCoreQuaternion.prepareSlerp(
                  humanPostureHeading(posture),
                  turned.rotation,
                )(weight),
              )
            : sampled.rotation !== undefined
              ? humanPostureHeadingAngles(turned.rotation)
              : sampled;
        return {
          ...posture,
          root:
            weight === 1
              ? turned.position
              : AutoMovieCoreVector3.prepareLerp(
                  posture.root,
                  turned.position,
                )(weight),
          yaw: heading.yaw,
          pitch: heading.pitch,
          roll: heading.roll,
        };
      },
    };
  });
  return (t: number): IAutoMovieMotionHumanPosture => {
    let posture: IAutoMovieMotionHumanPosture = initial;
    for (const { start, end, lay } of read)
      if (start <= t && t < end) posture = lay(t, posture);
    return posture;
  };
}
