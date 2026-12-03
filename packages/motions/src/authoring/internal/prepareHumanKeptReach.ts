import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmPlannedPlanned } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import type { HumanReachTrajectoryRead } from "../../compose/internal/HumanReachTrajectoryRead";
import { prepareHumanArmPlayedWritten } from "../../compose/internal/humanArmPlayedWritten";
import { prepareHumanClearanceSubjectsKeeper } from "../../compose/internal/humanClearanceSubjectsKeeper";
import { prepareHumanBeneath } from "./prepareHumanBeneath";

/* Plan clearance over the swept arm, then play the joints that were checked. */
export function prepareHumanKeptReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IKeptReach,
): IAutoMovieMotionHumanPreparedPosture {
  const { side, span } = props;
  const before: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
    context,
    props.end,
  );
  const keep: ReturnType<typeof prepareHumanClearanceSubjectsKeeper> =
    prepareHumanClearanceSubjectsKeeper(context, props.keep);
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rise: (ratio: number) => number = props.rise ?? share;
  const played: IAutoMovieMotionHumanArmTrajectory.Played = humanArmPlannedPlanned(
    context.body,
    span,
    [{
      side,
      rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
      goal: (posture, t) => keep(props.goal(posture, t), t),
      weight: (t: number): number => {
        if (t < span.ready) return rise((t - span.start) / (span.ready - span.start));
        if (t <= span.relax) return 1;
        return 1 - share((t - span.relax) / (span.end - span.relax));
      },
      ...(props.on === undefined ? {} : { on: props.on }),
    }],
    before,
  )[0]!;
  const write: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(side);
  return {
    type: "posture",
    name: `reach.keep.${side}.${span.start}.${span.end}`,
    slot: 0,
    start: span.start,
    end: span.end,
    over: true,
    channels: [`${side}Arm`, `${side}Hand`],
    driven: [`${side}Arm`],
    read(t: number): IAutoMovieMotionHumanPosture {
      const arm: IAutoMovieMotionHumanArmTrajectory.IPlayed = played(t);
      return write(context.entry.posture, arm, arm.digits);
    },
  };
}

interface IKeptReach {
  end: number;
  goal: HumanReachTrajectoryRead;
  keep: IAutoMovieMotionHumanReach.IKeep;
  on?: AutoMovieHumanoidBone;
  rise?: (ratio: number) => number;
  side: AutoMovieHumanSide;
  span: IAutoMovieMotionHumanArmPlanned.ISpan;
}
