import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { admitFixtureRange } from "../fixtureAdmission-operations/admitFixtureRange";
import { admitFixtureJoint } from "../fixtureAdmission-operations/admitFixtureJoint";

/**
 * Push a turntable through an angle profile and let it coast at release.
 *
 * @throws {Error} If `AutoMovieEngineMotionProfile.prepare` from
 *   `@automovie/engine` cannot admit `push`.
 */
export function turntable<Link extends string>(
  props: IAutoMovieMotionFixture.ITurntableProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const root: IAutoMovieRigidTransform = props.placement;
  const refused: IAutoMovieMotionFixture.IFailure | null =
    admitFixtureJoint(props.entity, props.spindle, "spindle", [
      "continuous",
    ]);
  if (refused !== null) return refused;
  const push: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(props.push);
  const releasing: IAutoMovieMotionFixture.IFailure | null =
    admitFixtureRange(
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
  function angle(t: number): number {
    return t < props.release
      ? push.at(t).value
      : released.value + released.rate * (t - props.release);
  }
  return {
    success: true,
    plan: {
      entity: props.entity,
      start: -Infinity,
      end: Infinity,
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root,
        links: {},
        travels: { [props.spindle]: angle(t) } as Partial<
          Record<Link, number>
        >,
      }),
      rate: (): null => null,
      cycles: [],
      instants: [
        { name: "push", time: push.start },
        { name: "release", time: props.release },
      ],
    },
  };
}
