import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import { fixtureAdmission } from "./fixtureAdmission";
import { fixtureFrame } from "./fixtureFrame";

/*
 * A pushed turntable, as `AutoMovieMotionFixture.turntable` documents it: the
 * push's angle until the release, then a coast at the push's rate there.
 */
export function fixtureTurntable<Link extends string>(
  props: IAutoMovieMotionFixture.ITurntableProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const refused: IAutoMovieMotionFixture.IFailure | null =
    fixtureAdmission.joint(props.entity, props.spindle, "spindle", [
      "continuous",
    ]);
  if (refused !== null) return refused;
  const push: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(props.push);
  const releasing: IAutoMovieMotionFixture.IFailure | null =
    fixtureAdmission.range(
      "release",
      props.release,
      push.start,
      push.end,
      "s",
      props.release >= push.start && props.release <= push.end,
    );
  if (releasing !== null) return releasing;
  // The disc keeps the angle and angular speed it had when let go.
  const released: IAutoMovieMotionProfile.IState = push.at(props.release);
  function angle(seconds: number): number {
    return seconds <= props.release
      ? push.at(seconds).value
      : released.value + released.rate * (seconds - props.release);
  }
  return {
    success: true,
    plan: {
      entity: props.entity,
      from: -Infinity,
      to: Infinity,
      pose: (seconds: number): IAutoMovieMotionPose<Link> => ({
        root: fixtureFrame.copy(props.placement),
        links: {},
        travels: { [props.spindle]: angle(seconds) } as Partial<
          Record<Link, number>
        >,
      }),
      rate: (): null => null,
      cycles: [],
      instants: [
        { name: "push", seconds: push.start },
        { name: "release", seconds: props.release },
      ],
    },
  };
}
