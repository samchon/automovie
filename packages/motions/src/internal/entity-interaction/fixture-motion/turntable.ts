import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { admitFixtureRange, admitFixtureJoint } from "../fixtureAdmission";

/**
 * Push a turntable through an angle profile and let it coast at release.
 *
 * The spindle holds the push's start angle beforehand and follows the profile
 * until `release`. It then keeps the release's angular rate in degrees per
 * second, with bearing friction omitted. A zero release rate holds the disc.
 * `plan.pose(seconds).travels[spindle]` is the unwrapped angle in degrees.
 * The plan publishes `push` and `release` and can be sampled throughout the
 * film.
 *
 * @param props The installed fixture, its continuous spindle, the angle
 *   profile in degrees and the release time in film seconds.
 * @returns The plan or a refusal. On `spindle`, name a continuous link. On
 *   `release`, choose a film second within the push's span, including either
 *   endpoint.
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
