import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/motionHumanHeld";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { uprightPose } from "./uprightPose";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";

/**
 * Moves a held prop along authored poses with one hand or two: a long tool
 * swung through its stroke, an infant laid in a cradle hold, a loop lifted
 * over a head.
 */
export function custodyMove<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMove<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const grip: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    props.lead,
    props.prop,
  );
  if (!grip.success) return grip;
  const held: NonNullable<typeof grip.value> = grip.value;
  const first: IAutoMovieMotionHumanCustody.IKey<Instant> | undefined =
    props.path[0];
  if (first === undefined)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "path",
      value: 0,
      reason: "a move names no pose of the prop",
      fix: "give the prop's pose at one instant at least",
    }]);
  const last: IAutoMovieMotionHumanCustody.IKey<Instant> = props.path.at(-1)!;
  const upright: Instant = props.upright ?? last.time;
  const uprightTime: number = props.phases.time(upright);
  const frameAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
    props.orientation === "upright"
      ? AutoMovieMotionHumanFrame.prepareAt(context, { target: props.frame })
      : undefined;
  const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = props.path.map(
    (
      key: IAutoMovieMotionHumanCustody.IKey<Instant>,
    ): IAutoMovieMotionHumanReach.IStage<Instant> => ({
      type: "goal",
      goal: {
        effector: { type: "held", prop: props.prop },
        target: {
          type: "offset",
          of: props.frame,
          transform: frameAt === undefined
            ? key.pose
            : uprightPose(key.pose, frameAt(props.phases.time(key.time)).rotation),
        },
        align: "frame",
        track: "live",
      },
      start: key.time,
    }),
  );
  if (uprightTime < props.phases.time(last.time))
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "upright",
      value: upright,
      reason: "the upright instant precedes the last prop key",
      fix: "return the body at or after the last key",
    }], uprightTime);
  const reached: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(
    context,
    {
      phases: { ...props.phases, end: uprightTime },
      side: props.lead,
      stages,
      upright,
      ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
    },
  );
  if (!reached.success) return reached;
  const reach: IAutoMovieMotionHumanPreparedPart =
    joinHumanParts([...reached.value.base, reached.value.part]);
  const lead: IAutoMovieMotionHumanPreparedPart = {
    ...reach,
    tracks: reach.tracks.map((track) =>
      track.type === "limb" && track.limb === `${props.lead}Arm`
        ? { ...track, end: props.phases.end }
        : track,
    ),
  };
  const support: ReturnType<typeof AutoMovieMotionHumanGrip.on> | undefined = props.support === undefined
    ? undefined
    : AutoMovieMotionHumanGrip.on(
            AutoMovieMotionHumanAuthoring.over(context, [lead]),
            {
              phases: props.phases,
              target: {
                type: "site",
                entity: props.prop,
                site: props.support.site,
              },
              side: props.support.side,
              freedom: props.support.freedom,
              time: props.support.start ?? first.time,
              ...(props.support.end === undefined
                ? {}
                : { release: props.support.end }),
            },
    );
  const custody: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
      contacts: [humanCustodyGrip(props.lead, props.prop, 0, 1)],
      holds: [humanHeldHold(context, held)],
  });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(reached.warnings ?? []),
    ...(support?.warnings ?? []),
  ];
  const findings: { warnings?: typeof warnings } = warnings.length === 0 ? {} : { warnings };
  return support?.success === false
    ? { ...support, ...findings }
    : {
        success: true,
        value: joinHumanParts(support === undefined ? [lead, custody] : [lead, support.value, custody]),
        ...findings,
      };
}
