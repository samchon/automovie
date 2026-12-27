import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import { movesFrame } from "../frame-owners/movesFrame";
import { movesIn } from "../frame-owners/movesIn";
import { releasedMembers } from "../joint-keeping/releasedMembers";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { stagingFinding } from "./stagingFinding";

/**
 * Tell which loose joints stand as their body leads them although something pushes or pulls a link behind them.
 *
 * Only a simulation lets such a joint give way, and it runs where the author asks for it. A push on the
 * mass of the whole body does not name such a link, and joints that a change releases meanwhile do give way.
 *
 * @param members Loose joints that nobody simulates, each over the life of its body.
 */
export function tellLedJoints(
  timed: ITimed,
  members: readonly ILooseRequest.IMember[],
): readonly IPasses.IFinding[] {
  const { staging, schedule: { seconds } } = timed;
  if (members.length === 0) return [];
  const loads: readonly ILoad[] = staging.statements.flatMap(
    ({ statement, frames, address }, number): readonly ILoad[] => {
      if (statement.type !== "influence") return [];
      const { type } = statement.law;
      const during: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      if (
        (type !== "force" && type !== "impulse" && type !== "tie") || !(during.start <= during.end)
      )
        return [];
      return [
        {
          name: address.path.join("/"),
          during,
          frames: type === "tie" ? frames : frames.slice(0, 1),
        },
      ];
    },
  );
  if (loads.length === 0) return [];
  const released: readonly ILooseRequest.IMember[] = releasedMembers(timed);
  return members.flatMap((member): readonly IPasses.IFinding[] => {
    const { body, loose } = member.part;
    const joints = loose === null ? undefined : staging.bodies[body]!.rig.rig.loose?.[loose];
    if (joints?.type !== "joints") return [];
    const load: ILoad | undefined = loads.find((one) =>
      reaches(one, member) && !released.some((free) => free.part.body === body && reaches(one, free)));
    return load === undefined
      ? []
      : [stagingFinding({
          kind: "uncalculated",
          severity: "warning",
          segments: ["bodies", body, "simulates"],
          value: joints.id,
          expected: "A simulation of joints behind which something pushes or pulls",
          reason: `"${load.name}" acts on a link behind the joints "${joints.id}", which nobody simulates. They stand as their body leads them and do not give way.`,
          fix: `Name "${joints.id}" in \`simulates\` of the body where they are seen to give way.`,
        })];
  });

  /** Whether a load acts on a link behind the joints of a member while these are loose. */
  function reaches(
    { during, frames }: ILoad,
    member: ILooseRequest.IMember,
  ): boolean {
    if (
      !overlapInTime(during, { start: seconds[member.from]!, end: seconds[member.to]! })
    )
      return false;
    const moves = movesIn(staging, [member]);
    return frames.some((frame) =>
      movesFrame(staging, frame, (part) => part.link !== null && moves(part)),
    );
  }
}

/** A statement that pushes or pulls at frames. */
interface ILoad {
  readonly name: string;
  readonly during: IAutoMovieMotionInterval;
  readonly frames: readonly IAutoMovieResolvedFrame[];
}
