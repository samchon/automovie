import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanQueueMarks } from "../ensemble/humanQueueMarks";
import { prepareDesired as humanCrowdPrepareDesired } from "../gait-admission/human-crowd/prepareDesired";

/**
 * Advance a queue: the head leaves for the exit and each other member steps up
 * into the place ahead.
 */
export function groupQueue(
  props: IAutoMovieMotionHumanGroup.IQueue,
): readonly IAutoMovieMotionHumanGroup.IMove[] {
  const members: readonly IAutoMovieMotionHumanEnsemble.IMember[] =
    props.ensemble.members;
  const marks: number[] = humanQueueMarks(members, props);
  const origin: IAutoMovieVector3 = members[0]!.place.at;
  const exit: IAutoMovieVector3 = props.exit;
  const distance: number = Math.hypot(exit.x - origin.x, exit.z - origin.z);
  const facing: number =
    (Math.atan2(exit.x - origin.x, exit.z - origin.z) * 180) / Math.PI;
  const desired = humanCrowdPrepareDesired(props.ensemble, { gait: "walk" });
  let time: number = props.time;
  return members.map(
    (
      member: IAutoMovieMotionHumanEnsemble.IMember,
      rank: number,
    ): IAutoMovieMotionHumanGroup.IMove => {
      const ahead: IAutoMovieMotionHumanEnsemble.IMember | undefined =
        members[rank - 1];
      const move: IAutoMovieMotionHumanGroup.IMove = {
        member: member.index,
        time,
        path: [member.place.at, ahead?.place.at ?? exit],
        facing,
      };
      time +=
        ((marks[rank - 1] ?? distance) - marks[rank]!) / desired(member).speed +
        (props.delay ?? 0);
      return move;
    },
  );
}
