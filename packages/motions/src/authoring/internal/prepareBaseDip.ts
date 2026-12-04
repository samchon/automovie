import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import { sitPlace } from "../../everyday/internal/sitPlace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../../internal/rider-placement/equestrian/prepareHipJoints";
import { admitBasePhaseSupport } from "./admitBasePhaseSupport";

/**
 * Prepare the planted part of the curtsy in everyday/internal/curtsy.ts.
 *
 * The crossed stance is already in the entry. Its constant ankle positions
 * and the two knee ranges bound the vertical pelvis path in closed form.
 */
export function prepareBaseDip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IDip<Instant>,
  entered: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, times }: IAutoMovieMotionHumanBase.IDip<Instant> = props;
  const start: number = phases.time(times.start);
  const deepest: number = phases.time(times.deepest);
  const end: number = phases.time(times.end);
  if (!(0 <= start && start < deepest && deepest < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: { start, deepest, end },
      reason: "the descent and return each need positive time",
      fix: "order the three instants within the phases",
    });
  const depth: number = AutoMovieMotionHumanRefusal.Bound.above(
    "depth",
    props.depth,
    0,
    "m",
  );
  const supports: ReturnType<typeof admitBasePhaseSupport> =
    admitBasePhaseSupport(context, phases.end);
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const opening: IAutoMovieVector3 = entry.pose.root?.translation ?? entry.posture.root;
  const rotation: IAutoMovieQuaternion =
    entry.pose.root?.rotation ?? humanPostureHeading(entry.posture);
  const hips: ReturnType<ReturnType<typeof prepareHipJoints>> =
    prepareHipJoints(body)(opening, rotation, entry.posture.joints.hips);
  const maximum: number = Math.min(limit("left"), limit("right"));
  if (depth > maximum + AutoMovieEngineFilmTolerance.REFINEMENT)
    throw depthRefusal("the pelvis would descend beyond the planted knees' flexion range");
  const lowered: IAutoMovieVector3 = { ...opening, y: opening.y - depth };
  const keys = [
    { time: start, root: opening },
    { time: deepest, root: lowered },
    { time: end, root: opening },
  ] as const;
  const poses: readonly IAutoMoviePose[] = keys.map(
    ({ root }): IAutoMoviePose => ({
      ...entry.pose,
      root: AutoMovieEngineTransform.of(root, rotation),
    }),
  );
  const window = { start, end };
  return prepareHumanPart({
    ...entered,
    tracks: [
      ...entered.tracks,
      prepareHumanRootTrack({
        ...window,
        position: keys.map(({ time, root }) => ({
          type: "stop",
          time,
          value: root,
        })),
        rotation: [{ type: "stop", time: start, value: rotation }],
      }),
      leg("left"),
      leg("right"),
    ],
    contacts: [
      ...entered.contacts.filter(({ part }): boolean => part !== "leftFoot" && part !== "rightFoot"),
      plant("left"),
      plant("right"),
    ],
    events: [
      { name: "deepest", time: deepest },
      { name: "upright", time: end },
    ],
  });

  function limit(side: AutoMovieHumanSide): number {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hips[side],
      entry.feet[side].ankle,
    );
    const [least] = sitPlace.band(body, side);
    const squared: number = offset.x * offset.x + offset.z * offset.z;
    return Math.max(
      0,
      offset.y - Math.sqrt(Math.max(0, least * least - squared)),
    );
  }

  function leg(side: AutoMovieHumanSide): ReturnType<typeof prepareHumanLimbTrack> {
    const foot = entry.feet[side];
    const goal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
      body,
      side,
    );
    try {
      return prepareHumanLimbTrack({
        ...window,
        body,
        limb: `${side}Leg`,
        command: "AutoMovieMotionHumanBase.dip",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: keys.map(
          ({ time, root }, index): IHumanLimbKey => ({
            type: "stop",
            time,
            pose: poses[index]!,
            goal: {
              ...goal({ root, yaw: entry.posture.yaw }, foot, false),
              rotation: foot.rotation,
              reach: "exact",
            },
          }),
        ),
      });
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach") throw error;
      throw depthRefusal(error.reason);
    }
  }

  function plant(side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart["contacts"][number] {
    const part = `${side}Foot` as const;
    const saved = entered.contacts.find(
      (contact): boolean => contact.part === part,
    );
    return {
      ...saved,
      part,
      kind: "plant",
      start: 0,
      end: 1,
      support: supports[side],
    };
  }

  function depthRefusal(reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "depth",
      value: depth,
      feasible: { kind: "range", minimum: 0, maximum, unit: "m" },
      reason,
      fix: "dip less or narrow the stance",
    });
  }
}
