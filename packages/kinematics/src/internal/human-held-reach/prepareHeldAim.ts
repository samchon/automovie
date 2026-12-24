import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionHumanReachGoalStage as Stage,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IHandStage } from "../human-goals/IHandStage";
import { goalFrame } from "../human-goals/goalFrame";
import { motionFailure } from "../motion/motionFailure";
import { heldMaterial } from "./heldMaterial";

/** Aim one site around another. The reach already supplies both ramps. */
export function prepareHeldAim(
  context: IGoalContext, row: Reader.IAction, side: AutoMovieHumanSide,
  aim: Extract<IHumanAction.Part, { type: "aim" }>["props"], stage: Stage<string>, base: IHandStage,
  opening: number, back: number, times: ReadonlyMap<string, number>,
): IAutoMovieResult<IHandStage, IAutoMovieCompilerFinding, null> {
  const { effector, root, rise, fall, axis, target } = aim;
  const anchor = stage.goal.effector;
  const contact = base.material;
  if (!contact || anchor.type !== "held" || effector.type !== "held" || anchor.prop !== effector.prop ||
      root !== side + "Hand" || aim.delay !== undefined || (aim.peak !== undefined &&
        aim.peak !== 1) ||
      times.get(aim.start) !== opening || times.get(aim.end) !== back ||
      typeof rise !== "object" || times.get(rise.start) !== opening || times.get(rise.end) !== base.start ||
      typeof fall !== "object" || times.get(fall.start) !== base.end || times.get(fall.end) !== back)
    return motionFailure("motion.aim", "service", row.action, "one wrist and coincident reach and aim ramps",
      "The aimed site requires another controller or clock.", [row.action, side]);
  const carried = heldMaterial(
    context,
    row,
    side,
    { ...stage, goal: { ...stage.goal, effector } },
    opening,
    Math.min(back, row.interval.end),
  );
  if (!carried.success) return carried;
  const pivot = contact.position;
  const delta = V.subtract(carried.value.position, pivot);
  const length = V.length(axis);
  // Detect overflow in vector length arithmetic.
  if (length > 0 && length < Infinity) {
    // Valid aimed axis.
  } else return motionFailure("motion.aim", "parameter", row.action,
    "a finite direction", "The aimed site has no axis.", [row.action, side]);
  const direction = Q.rotateVector(carried.value.rotation, V.normalize(axis));
  const along = V.dot(delta, direction);
  const lateral = V.cross(delta, direction);
  const square = V.dot(lateral, lateral);
  function turnTo(held: Frame, mark: Frame): ReturnType<IHandStage["wrist"]> {
    const point = Rigid.preparePoint(held)(pivot);
    const ray = V.subtract(mark.position, point);
    // Rotation preserves distance to the anchor. Intersect the local
    // forward ray with the sphere of that radius, then align the radii.
    const radial2 = V.dot(ray, ray) - square;
    const distance = radial2 >= 0 ? Math.sqrt(radial2) - along : -1;
    // Detect overflow or target inside anchor sphere.
    if (distance > 0 && distance < Infinity && V.length(ray) > 0) {
      // Valid ray intersection beyond anchor sphere.
    } else return motionFailure("motion.aim", "reach", row.action, "a target beyond the aimed site",
      "The held ray cannot reach the target from this contact.", [row.action, side]);
    const current = Q.rotateVector(
      held.rotation,
      V.addScaled(delta, direction, distance),
    );
    const turn = Rotation.prepareShortestArcFrom(V.normalize(current))(
      V.normalize(ray),
    );
    const rotation = Q.multiply(turn, held.rotation);
    return {
      success: true,
      value: {
        position: V.subtract(point, Q.rotateVector(rotation, pivot)),
        rotation,
      },
    };
  }
  let frozen = target.type === "world" ? target.transform : undefined;
  if (!frozen && aim.track === "frozen") {
    const instant = { filmSecond: opening };
    const owner = context.base(row.performer, instant);
    if (!owner) return motionFailure("motion.aim", "reference", row.performer,
      "an entered body", "The opening pose is unavailable.", [row.action, side]);
    const frame = goalFrame(context, target, instant, owner);
    if (!frame.success) return frame;
    frozen = frame.value;
  }
  if (base.fixed && frozen) {
    const result = turnTo(base.fixed, frozen);
    if (!result.success) return result;
    return {
      success: true,
      value: {
        ...base,
        fixed: result.value,
        wrist: () => result,
        independent: () => result,
      },
    };
  }
  return {
    success: true,
    value: {
      ...base,
      fixed: undefined,
      independent: undefined,
      wrist(instant, owner) {
        const held = base.wrist(instant, owner);
        if (!held.success) return held;
        if (frozen) return turnTo(held.value, frozen);
        const mark = goalFrame(context, target, instant, owner);
        return mark.success ? turnTo(held.value, mark.value) : mark;
      },
    },
  };
}
