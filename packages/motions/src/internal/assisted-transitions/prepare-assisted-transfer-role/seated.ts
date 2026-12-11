import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanObject,
} from "../../../perform/AutoMovieMotionHumanObject";
import { FORWARD } from "../../reference-frames/FORWARD";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { ISeat } from "./ISeat";
import { at } from "./at";
import { offset } from "./offset";

/**
 * Resolve a named seat on the staged prop: a level, bounded seat below 0.4 of
 * the stature, the station `along` its front edge inside its width and a
 * pelvis's depth into it (half the seat's depth, at most a tenth of the
 * stature).
 */
export function seated(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>,
  end: "from" | "to",
): IAutoMovieResult<ISeat, IAutoMovieMotionError, null> {
  const ref: IAutoMovieMotionHumanAssistedTransfer.ISeatReference =
    context.params[end];
  const affordances: IAutoMovieAffordance[] = [
    ...(context.prop(ref.prop).prop.affordances ?? []),
  ];
  const found: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean =>
      a.id === ref.point && a.kind === "seat",
  );
  if (
    found === undefined ||
    found.depth === undefined ||
    found.width === undefined
  )
    return refuse(ref.point, "the staged affordance has no bounded seat");
  const site: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: ref.prop,
    site: ref.point,
  };
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: site },
  )(0);
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  if (
    up.y < 0.999 ||
    frame.position.y <= 0 ||
    frame.position.y >= context.body.measure.stature * 0.4
  )
    return refuse(
      ref.point,
      "the seat is not level and within the admitted grounded transfer height",
    );
  const along: number = ref.along ?? 0;
  if (Math.abs(along) >= found.width / 2)
    return refuse(along, "the requested seated station lies beyond the edge");
  const placed: IAutoMovieRigidTransform = context
    .prop(ref.prop)
    .frame(context.offset);
  const prepared = AutoMovieMotionHumanObject.prepareSeat({ affordances }, ref.point);
  if (!prepared.success)
    return {
      ...prepared,
      errors: prepared.errors.map((error): IAutoMovieMotionError => ({
        ...error,
        location: { ...error.location, filmTime: context.offset, point: frame.position, subject: ref.prop },
      })),
    };
  const record: IAutoMovieMotionHumanSeated.ISeat = prepared.value(placed);
  const edge: IAutoMovieVector3 = at(
    context,
    offset(site, { x: along, y: 0, z: 0 }),
  );
  const heading: number =
    (Math.atan2(
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, FORWARD).x,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, FORWARD).z,
    ) *
      180) /
    Math.PI;
  return {
    success: true,
    value: {
      site,
      frame,
      along,
      station: Math.min(found.depth / 2, context.body.measure.stature * 0.1),
      turn: ((heading - context.entry.posture.yaw + 540) % 360) - 180,
      edge,
      seat: { ...record, at: edge },
    },
  };

  function refuse(value: unknown, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return {
      success: false,
      value: null,
      errors: [toHumanMotionError({
        kind: "affordance",
        performer: context.subject,
        axis: end,
        value,
        reason,
        fix: "name a level, bounded seat and stage the transfer at its front edge",
      }, context.offset)],
    };
  }
}
