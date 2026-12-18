import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../part-composition/extendHumanAuthoringContext";
import { reachPrepareArm } from "../reach/reachPrepareArm";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { gripOn } from "../grip/gripOn";
import { humanHeldHold } from "../held-prop/humanHeldHold";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanCustodyGrip } from "../prop-custody/humanCustodyGrip";
import { uprightPose } from "./uprightPose";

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
  const frameAt: ReturnType<typeof prepareReferenceFrameAt> | undefined =
    props.orientation === "upright"
      ? prepareReferenceFrameAt(context, { target: props.frame })
      : undefined;
  const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = [];
  const warnings: IAutoMovieMotionError[] = [...(grip.warnings ?? [])];
  const errors: IAutoMovieMotionError[] = [];
  for (const [index, key] of props.path.entries()) {
    const pose: IAutoMovieRigidTransform | IAutoMovieMotionFrameTarget = key.pose;
    if (isFrameTarget(pose)) {
      // A place stated from other frames is the goal itself; what it reads of
      // the moved prop is that prop as the action is entered, since the prop
      // moves with the hand that seeks it.
      if (frameAt !== undefined)
        return withContactWarnings(humanValidationFailure(context, [{
          kind: "parameter",
          axis: `path[${index}].pose`,
          value: pose,
          reason: "an upright carriage turns a pose stated in the path's frame, not a place stated from other frames",
          fix: "state the pose in the path's frame, or carry the prop as held",
        }], props.phases.time(key.time)), { warnings });
      stages.push({
        type: "goal",
        goal: {
          effector: { type: "held", prop: props.prop },
          target: enterMoved(pose, props.prop),
          align: "frame",
          track: "live",
        },
        start: key.time,
      });
      continue;
    }
    const frame: ReturnType<NonNullable<typeof frameAt>> | undefined = frameAt?.(
      props.phases.time(key.time),
    );
    warnings.push(...(frame?.warnings ?? []));
    if (frame?.success === false) {
      errors.push(...frame.errors);
      continue;
    }
    stages.push({
      type: "goal",
      goal: {
        effector: { type: "held", prop: props.prop },
        target: {
          type: "offset",
          of: props.frame,
          transform: frame === undefined
            ? pose
            : uprightPose(pose, frame.value.rotation),
        },
        align: "frame",
        track: "live",
      },
      start: key.time,
    });
  }
  if (errors.length > 0)
    return { success: false, value: null, errors, warnings };
  if (uprightTime < props.phases.time(last.time))
    return withContactWarnings(humanValidationFailure(context, [{
      kind: "parameter",
      axis: "upright",
      value: upright,
      reason: "the upright instant precedes the last prop key",
      fix: "return the body at or after the last key",
    }], uprightTime), { warnings });
  const reached: ReturnType<typeof reachPrepareArm> = reachPrepareArm(
    context,
    {
      phases: { ...props.phases, end: uprightTime },
      side: props.lead,
      stages,
      upright,
      ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
    },
  );
  if (!reached.success) return withContactWarnings(reached, { warnings });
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
  const support: ReturnType<typeof gripOn> | undefined = props.support === undefined
    ? undefined
    : gripOn(
            extendHumanAuthoringContext(context, [lead]),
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
  warnings.push(...(reached.warnings ?? []), ...(support?.warnings ?? []));
  const findings: { warnings?: typeof warnings } = warnings.length === 0
    ? {}
    : { warnings };
  return support?.success === false
    ? { ...support, ...findings }
    : {
        success: true,
        value: joinHumanParts(
          support === undefined
            ? [lead, custody]
            : [lead, support.value, custody],
        ),
        ...findings,
      };
}

/** Whether a key states a place from frames rather than a pose. */
function isFrameTarget(
  pose: IAutoMovieRigidTransform | IAutoMovieMotionFrameTarget,
): pose is IAutoMovieMotionFrameTarget {
  return typeof (pose as { type?: unknown }).type === "string";
}

/**
 * The target with every frame read off the moved prop held where the prop
 * stood as the action was entered: that frame's entered place kept beside the
 * world's origin (`IAutoMovieMotionFrameTargetKept`).
 */
function enterMoved(
  target: IAutoMovieMotionFrameTarget,
  prop: string,
): IAutoMovieMotionFrameTarget {
  if ((target as { entity?: unknown }).entity === prop)
    return { type: "kept", of: target, from: ORIGIN, to: ORIGIN };
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(target))
    out[key] =
      typeof value === "object" && value !== null && !Array.isArray(value) &&
        typeof (value as { type?: unknown }).type === "string"
        ? enterMoved(value as IAutoMovieMotionFrameTarget, prop)
        : value;
  return out as unknown as IAutoMovieMotionFrameTarget;
}

const ORIGIN: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};
