import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareLayPreparedRoot } from "../prepared-track-sampling/prepareLayPreparedRoot";

/** Read an independent base root without evaluating the hands the prop drives. */
export function prepareHumanDrivenBasePosture({
  context,
  motion,
}: Pick<IAutoMovieMotionHumanSegment, "context" | "motion">):
  | ((t: number) => IAutoMovieMotionHumanPosture)
  | undefined {
  if (context.carrier !== undefined || motion.overlay === true) return undefined;

  const roots: IAutoMovieMotionHumanPreparedRoot[] = [];
  for (const track of motion.tracks) {
    if (track.type === "posture" && track.channels.includes("root"))
      return undefined;
    if (track.type !== "root") continue;
    if (track.input !== undefined || track.source !== undefined)
      return undefined;
    roots.push(track);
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
  const read = roots.map((track) => ({
    start: track.start,
    end: track.end >= motion.end - 1e-9 ? Infinity : track.end,
    lay: prepareLayPreparedRoot(track),
  }));
  return (t: number): IAutoMovieMotionHumanPosture => {
    let posture: IAutoMovieMotionHumanPosture = initial;
    for (const { start, end, lay } of read)
      if (start <= t && t < end) posture = lay(t, [], posture);
    return posture;
  };
}
