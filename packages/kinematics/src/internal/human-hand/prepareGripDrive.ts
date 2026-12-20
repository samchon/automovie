import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { MeetingFrames } from "../human-goals/prepareMeetings";
import { prepareReach } from "../human-goals/prepareReach";
import { motionFailure } from "../motion/motionFailure";

interface IGripDrive {
  arm: IGoalTrack;
  contacts: readonly Reader.IContact[];
}

export function prepareGripDrive(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "gripDrive" }>["props"],
): IAutoMovieResult<IGripDrive, IAutoMovieCompilerFinding, null> {
  const { target, effector, time, start, end, release = props.holdEnd ?? "end" } = props;
  const { performer, action } = row;
  const { side } = effector;
  if (target.type !== "site" || target.entity === undefined || !context.props.drives?.has(target.entity))
    return motionFailure("motion.grip", "reference", action, "a site on a driven prop",
      "No articulation carries this target.", ["target"]);
  if (effector.surface !== "grip")
    return motionFailure("motion.grip", "service", effector.surface ?? "palm", "a measured grip socket",
      "This surface requires a separate contact solution.", ["effector", "surface"]);
  const prop: string = target.entity;
  const close: number | undefined = row.instants.find((item) => item.name === time)?.filmSecond;
  const open: number | undefined = row.instants.find((item) => item.name === release)?.filmSecond;
  if (close === undefined || open === undefined || !(close < open))
    return motionFailure("motion.grip", "timing", release, "an ordered grip interval",
      "The grip must close before it opens.", ["release"]);
  const stop: number = Math.min(open, row.interval.end);
  if (context.custody?.some((item) => item.carrier === performer && item.bone === `${side}Hand` &&
      item.interval.start < stop && item.interval.end > close))
    return motionFailure("motion.grip", "conflict", side, "a free operating hand",
      "The hand already carries a prop during this grip.", ["effector", "side"]);
  // The prop reader owns the mechanism, including its entry travel and any cut.
  // The wrist follows that exact moving site through the common reach solver.
  const arm = prepareReach(context, meetings, row, {
    side, start, back: end,
    stages: [{ type: "goal", start: time, end: release, touch: true,
      goal: { effector, target, align: "frame", track: "live" } }],
  });
  if (!arm.success) return arm;
  return { success: true, value: { arm: arm.value, contacts: close < stop ? [{
    performer, action, start: close, end: stop, kind: "grip", counterpart: prop,
    part: `${side}Hand`, support: { kind: "prop", subject: prop, point: target.site, carries: false },
  }] : [] } };
}
