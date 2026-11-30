import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieJoint,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
} from "@automovie/interface";

import { fixtureAdmission } from "./fixtureAdmission";
import { fixtureFrame } from "./fixtureFrame";
import { latestMotion } from "./latestMotion";

/*
 * A rocked seesaw, as `AutoMovieMotionFixture.seesaw` documents it: held level,
 * dropped to its front end at the release, then rocked end to end by each
 * push-off on the minimum-jerk profile.
 */
export function fixtureSeesaw<Link extends string>(
  props: IAutoMovieMotionFixture.ISeesawProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const refused: IAutoMovieMotionFixture.IFailure | null =
    beamStops(props) ??
    fixtureAdmission.range("rock", props.rock, 0, null, "s", props.rock > 0) ??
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
  function angle(seconds: number): number {
    const phase: IRock | undefined = latestMotion(rocks, seconds);
    if (phase === undefined) return 0;
    const share: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (seconds - phase.start) / rock,
    );
    return phase.from + (phase.to - phase.from) * share;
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
        travels: { [props.beam]: angle(seconds) } as Partial<
          Record<Link, number>
        >,
      }),
      rate: (): null => null,
      cycles: [],
      instants: [
        { name: "release", seconds: settle },
        { name: "landed", seconds: settle + rock },
        ...pushes.flatMap(
          (at: number, k: number): IAutoMovieMotionEntityPlan.IInstant[] => [
            { name: `push${k + 1}`, seconds: at },
            { name: `land${k + 1}`, seconds: at + rock },
          ],
        ),
      ],
    },
  };
}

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
    return fixtureAdmission.revolute(props.entity, props.beam, "beam");
  const maximum: number = Math.max(
    0,
    Math.min(90, -beam.limit.min, beam.limit.max),
  );
  return fixtureAdmission.range(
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
