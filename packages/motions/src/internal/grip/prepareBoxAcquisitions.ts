import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareSelectiveSetDownPinch } from "../grasp/prepareSelectiveSetDownPinch";
import type { IGrasp } from "./IGrasp";
import { acquiredGrip } from "./acquiredGrip";
import { prepareHandBackTurn } from "./prepareHandBackTurn";
import { readGripSocket } from "./readGripSocket";

/** A rigid box offers opposed faces at the material grip's declared aperture. */
export function prepareBoxAcquisitions<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  subject: string,
  grasp: IGrasp,
  closed: number,
): IGrasp[] {
  const [collider, extra] = grasp.colliders ?? [];
  if (
    grasp.kind !== "precision" ||
    collider?.shape.kind !== "box" ||
    extra !== undefined ||
    grasp.aperture === undefined ||
    Math.abs(2 * collider.shape.halfExtents.x - grasp.aperture) >
      AutoMovieEngineFilmTolerance.REFINEMENT
  )
    return [];
  const shape = collider.shape;
  let pinch: ReturnType<typeof prepareSelectiveSetDownPinch>;
  try {
    pinch = prepareSelectiveSetDownPinch(context.body, props.side, shape);
  } catch (error) {
    if (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "item"
    )
      return [];
    throw error;
  }
  if (pinch?.item === undefined) return [];
  const wristAt = AutoMovieEngineRigidTransform.prepareParent(pinch.item);
  const local = AutoMovieEngineRigidTransform.prepareRelative(
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(
      closed,
    ),
  );
  const rest = readGripSocket(context.body, props.side);
  const symmetry = context.prop(subject).prop.affordances?.find(
    ({ id }) => id === props.target.site,
  )?.symmetry;
  const frames = [collider.frame];
  if (symmetry === "round" || symmetry === "half") {
    const world = AutoMovieEngineRigidTransform.prepareCompose(collider.frame)(
      shape.transform,
    );
    frames.push(
      AutoMovieEngineRigidTransform.prepareParent(shape.transform)({
        position: world.position,
        rotation: AutoMovieEngineQuaternion.multiply(
          world.rotation,
          prepareHandBackTurn(180),
        ),
      }),
    );
  }
  return frames.map((frame) => {
    const wrist = wristAt(frame);
    return acquiredGrip(
      { ...grasp, opposedPads: true },
      props.target,
      local,
      rest,
      { point: wrist.position, rotation: wrist.rotation },
      pinch.joints,
    );
  });
}
