import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanSeated,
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
import type { ISeat } from "./ISeat";
import { at } from "./at";
import { offset } from "./offset";
import { refuse } from "./refuse";

/**
 * Resolve a named seat on the staged prop: a level, bounded seat below 0.4 of
 * the stature, the station `along` its front edge inside its width and a
 * pelvis's depth into it (half the seat's depth, at most a tenth of the
 * stature).
 */
export function seated(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>,
  end: "from" | "to",
): ISeat {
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
    refuse(end, ref.point, "the staged affordance has no bounded seat");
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
    refuse(
      end,
      ref.point,
      "the seat is not level and within the admitted grounded transfer height",
    );
  const along: number = ref.along ?? 0;
  if (Math.abs(along) >= found!.width! / 2)
    refuse(end, along, "the requested seated station lies beyond the edge");
  const placed: IAutoMovieRigidTransform = context
    .prop(ref.prop)
    .frame(context.offset);
  const record: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.prepareSeat(
      { affordances },
      ref.point,
    )(placed);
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
    site,
    frame,
    along,
    station: Math.min(found!.depth! / 2, context.body.measure.stature * 0.1),
    turn: ((heading - context.entry.posture.yaw + 540) % 360) - 180,
    edge,
    seat: { ...record, at: edge },
  };
}
