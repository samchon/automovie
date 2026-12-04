import { AutoMovieEngineKeyframeSearch, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieJoint,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { admitFixtureRange, admitFixtureRevoluteJoint } from "../fixtureAdmission";

/* One timed swing of the beam, in degrees. */
interface IRock {
  start: number;
  from: number;
  to: number;
}

/* Both ground stops must lie inside the beam's admitted rotation. */
function beamStops<Link extends string>(
  props: IAutoMovieMotionFixture.ISeesawProps<Link>,
): IAutoMovieMotionFixture.IFailure | null {
  const beam: IAutoMovieJoint | undefined = props.entity.rig.bones.find(
    (bone: (typeof props.entity.rig.bones)[number]): boolean =>
      bone.bone === props.beam,
  )?.joint;
  if (beam?.type !== "revolute")
    return admitFixtureRevoluteJoint(props.entity, props.beam, "beam");
  const maximum: number = Math.max(
    0,
    Math.min(90, -beam.limit.min, beam.limit.max),
  );
  return admitFixtureRange(
    "limit",
    props.limit,
    0,
    maximum,
    "degrees",
    props.limit > 0 && props.limit < 90 && props.limit <= maximum,
  );
}

/*
 * A push-off that starts before the previous rock has landed.
 */
function spaced<Link extends string>(
  props: IAutoMovieMotionFixture.ISeesawProps<Link>,
): IAutoMovieMotionFixture.IFailure | null {
  for (let k: number = 0; k < props.pushes.length; ++k) {
    const before: number = k === 0 ? props.settle : props.pushes[k - 1]!;
    const at: number = props.pushes[k]!;
    if (at >= before + props.rock) continue;
    return {
      success: false,
      axis: `pushes[${k}]`,
      value: at,
      feasible: {
        type: "range",
        minimum: before + props.rock,
        maximum: null,
        unit: "s",
      },
      reason: `push-off ${k + 1} at ${at} s starts before the previous rock lands at ${before + props.rock} s`,
      fix: "space the push-offs at least one rock apart, the first one rock after the release",
    };
  }
  return null;
}

/**
 * Rock a seesaw between its ground stops on a rider's push-off cues.
 *
 * The beam holds level until `settle`, then reaches `limit` degrees over
 * `rock` seconds. Each push-off moves it to the opposite limit in the same
 * duration. Each rock starts and ends at rest on the Flash and Hogan
 * minimum-jerk profile. The beam holds between pushes and after the last. The
 * plan publishes `release`, `landed`, then `push1`, `land1`, and so on.
 * `plan.pose(seconds).travels[beam]` is the beam angle in degrees. Use the
 * `landed` instant to cue a rider who waits for the first end to reach its
 * stop. The plan can be sampled throughout the film.
 *
 * @param props The installed fixture and the explicit release and push-off
 *   times in film seconds. An empty `pushes` list leaves the first end down.
 * @returns The plan or a refusal. On `beam`, name a revolute link. On
 *   `limit`, give a positive angle below 90 degrees whose positive and
 *   negative stops fit the joint. On `rock`, give a positive duration. On
 *   `pushes[index]`, leave at least one rock from the previous cue.
 */
export function seesaw<Link extends string>(
  props: IAutoMovieMotionFixture.ISeesawProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const root: IAutoMovieRigidTransform = props.placement;
  const refused: IAutoMovieMotionFixture.IFailure | null =
    beamStops(props) ??
    admitFixtureRange(
      "rock",
      props.rock,
      0,
      null,
      "s",
      props.rock > 0,
    ) ??
    spaced(props);
  if (refused !== null) return refused;
  const { settle, rock, limit, pushes } = props;
  // Prepare each rock's starting side. A read needs only the latest rock.
  const rocks: IRock[] = [
    { start: settle, from: 0, to: limit },
    ...pushes.map((start: number, index: number): IRock => {
      const from: number = index % 2 === 0 ? limit : -limit;
      return { start, from, to: -from };
    }),
  ];
  const rocking: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    rocks.length,
    (index: number): number => rocks[index]!.start,
  );
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function angle(t: number): number {
    const phase: IRock | undefined = rocks[rocking(t) - 1];
    if (phase === undefined) return 0;
    return (
      phase.from + (phase.to - phase.from) * share((t - phase.start) / rock)
    );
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
        travels: { [props.beam]: angle(t) } as Partial<Record<Link, number>>,
      }),
      rate: (): null => null,
      cycles: [],
      instants: [
        { name: "release", time: settle },
        { name: "landed", time: settle + rock },
        ...pushes.flatMap(
          (at: number, k: number): IAutoMovieMotionEntityPlan.IInstant[] => [
            { name: `push${k + 1}`, time: at },
            { name: `land${k + 1}`, time: at + rock },
          ],
        ),
      ],
    },
  };
}
