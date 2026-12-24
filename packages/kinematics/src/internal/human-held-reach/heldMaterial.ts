import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionHumanReachGoalStage as Stage,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import { propMaterial } from "./propMaterial";

export function heldMaterial(
  context: IGoalContext,
  row: Reader.IAction,
  side: AutoMovieHumanSide,
  stage: Stage<string>,
  start: number,
  end: number,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const { effector } = stage.goal;
  const path: string[] = [row.action, stage.start, "effector"];
  if (effector.type !== "held")
    return motionFailure("motion.reach", "service", effector.type, "a held prop",
      "The requested effector has no grip transform.", path);
  const { prop } = effector;
  const socket: string = side === "left" ? "gripLeft" : "gripRight";
  let hold: Reader.ICustody | undefined;
  for (const candidate of context.custody ?? []) {
    if (candidate.prop !== prop) continue;
    const { start: from, end: until } = candidate.interval;
    // As in prop playback, a terminal instant reads the left limit. A static
    // performance has just one pose. A span can end exactly at release.
    const active: boolean = start < end
      ? from < end && start < until && from < until
      : start !== context.terminal
        ? from <= start && start < until
        : start === 0
          ? from === 0 && until === 0
          : from < start && start <= until;
    if (!active) continue;
    if (hold) return motionFailure("motion.reach", "conflict", prop, "one uninterrupted grip",
      "The prop has competing or changing attachments during the reach.", [...path, "prop"]);
    hold = candidate;
  }
  if (!hold || hold.carrier !== row.performer || hold.site !== socket ||
      hold.interval.start > start || hold.interval.end < end)
    return motionFailure("motion.reach", "reference", prop, "the prop held in the reaching hand",
      "The grip does not cover this reach.", [...path, "prop"]);
  if (hold.moving) return motionFailure("motion.reach", "service", prop, "a rigid grip",
    "The prop moves relative to the hand during the reach.", [...path, "prop"]);
  const grip = context.rigs.get(row.performer)?.sites.get(socket);
  if (!grip || grip.bone !== `${side}Hand` || hold.bone !== grip.bone)
    return motionFailure("motion.reach", "reference", socket, "a measured grip on the reaching wrist",
      "The hand and its attachment do not share a wrist frame.", path);

  const local = propMaterial(effector, context.props.sites.get(prop), path);
  if (!local.success) return local;
  // Drake a09e1934 math/rigid_transform.h:738-743,809-817 and
  // math/test/rigid_transform_test.cc:431-472. Custody already inverted
  // the prop handle, so wrist_from_prop = wrist_from_grip * grip_from_prop.
  const wrist: Frame = Rigid.prepareCompose(grip.frame)(hold.frame);
  const material: Frame = local.value
    ? Rigid.prepareCompose(wrist)(local.value)
    : wrist;
  const { x, y, z } = material.position;
  // Detect overflow in composed transform arithmetic.
  if (
    Math.abs(x) === Infinity ||
    Math.abs(y) === Infinity ||
    Math.abs(z) === Infinity
  )
    return motionFailure("motion.reach", "range", prop, "a representable wrist offset",
      "The composed material point exceeds the coordinate range.", path);
  return { success: true, value: material };
}
