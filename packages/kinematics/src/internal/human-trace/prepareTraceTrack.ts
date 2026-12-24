import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { motionFailure } from "../motion/motionFailure";
import type { ITracePath } from "./ITracePath";
import type { TraceEntry } from "./TraceEntry";
import { traceFrame } from "./traceFrame";

export function prepareTraceTrack(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "traceAlong" }>["props"],
  path: ITracePath,
  entered: TraceEntry = context.base,
): Result<IGoalTrack, Finding, null> {
  const { performer, action } = row;
  const { effector, frame, elbow, contact } = props;
  const { start, touch } = path;
  const end: number = Math.min(path.end, row.interval.end);
  if (effector.type !== "held")
    return motionFailure("motion.trace", "service", effector.type, "a rigidly held tool",
      "This effector requires a separate surface and rate solve.", [action, "effector"]);
  if ((contact && contact.type !== "fixed") || (elbow && elbow.type !== "pole"))
    return motionFailure("motion.trace", "service", action, "a fixed turn and an entered or explicit elbow pole",
      "This trace needs a turn or elbow solve.", [action, contact && contact.type !== "fixed" ? "contact" : "elbow"]);

  const { prop } = effector;
  const hold = context.custody?.find((item) => item.prop === prop && item.carrier === performer &&
    item.interval.start <= start && (item.interval.end > start || (start === end && item.interval.end === start)));
  if (!hold || (hold.site !== "gripLeft" && hold.site !== "gripRight"))
    return motionFailure("motion.trace", "reference", prop, "a tool held by the performer at entry",
      "The trace has no entered grip.", [action, props.start, "effector", "prop"]);
  const side: AutoMovieHumanSide = hold.site === "gripLeft" ? "left" : "right";
  const material = heldMaterial(
    context,
    row,
    side,
    {
      type: "goal",
      start: props.start,
      goal: { effector, target: frame },
    },
    start,
    end,
  );
  if (!material.success) return material;

  const entry: Reader.IInstant = {
    filmSecond: start,
    side: hold.interval.start < start ? "left" : "right",
  };
  const owner = entered(performer, entry);
  if (owner && "success" in owner) return owner;
  const hand = owner?.bones?.[Index[`${side}Hand`]];
  const middle = owner?.bones?.[Index[`${side}LowerArm`]];
  if (!owner || !hand || !middle)
    return motionFailure("motion.trace", "reference", performer, "a posed wrist and elbow at trace entry",
      "The trace cannot recover its entered grip attitude.", [action, props.start]);
  const carrier = traceFrame(context, row, hold, frame, start, end);
  if (!carrier.success) return carrier;
  const resolve = carrier.value;
  const opening = resolve({ filmSecond: start, side: "right" }, owner);
  if (!opening.success) return opening;
  // Drake a09e1934 math/rigid_transform.h:738-744,760-769,809-817 and
  // math/test/rigid_transform_test.cc:446-472. A rigid grip keeps the
  // wrist-to-tip rotation constant, so preserving the wrist's relative
  // rotation preserves the entire material frame. Only its origin travels.
  const wrist: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
  const offset: Vector = material.value.position;
  const tip: Vector = Rigid.preparePoint(wrist)(offset);
  const miss: number = V.distance(
    tip,
    Rigid.preparePoint(opening.value)(path.at(start)),
  );
  if (!(miss <= Film.FILM_SITE))
    return motionFailure("motion.trace", "contact", miss, "the entered material site at the first vertex",
      "The tool would jump to the start of the trace.", [action, "path", "points", 0]);
  const relative = Q.multiply(
    Q.inverse(opening.value.rotation),
    wrist.rotation,
  );
  const arm: Vector = Q.rotateVector(relative, offset);
  const hint: Vector = middle.worldPosition;
  let bound: number = Film.FILM_SITE;
  if (touch) for (const { key, source, value, unit } of row.defaults) {
    if (key !== "contact.touch") continue;
    if (
      source.type === "provisional" ||
      !(source.type === "cited" ? source.citation : source.formula).trim()
    )
      return motionFailure("motion.trace", "service", key, "a sourced touch distance",
        "The material contact tolerance lacks evidence.", [action, key]);
    if (
      unit !== "m" ||
      typeof value !== "number" ||
      !(value >= 0 &&
      value < Infinity)
    )
      return motionFailure("motion.trace", "range", key, "a nonnegative distance in metres",
        "The material contact tolerance is invalid.", [action, key]);
    bound = Math.min(bound, value);
  }
  const limits = [{ contact: offset, bound }];
  return { success: true, value: {
    performer, action, held: prop, limb: `${side}Arm`, start, end,
    at(instant, actor) {
      const t: number = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const live = resolve(instant, actor);
      if (!live.success) return live;
      let bend: Vector;
      if (elbow) {
        const pole = goalFrame(context, elbow.target, instant, actor);
        if (!pole.success) return pole;
        bend = pole.value.position;
      } else bend = Rigid.preparePoint(actor.root)(hint);
      const point: Vector = Rigid.preparePoint(live.value)(V.subtract(path.at(t), arm));
      if (
        !(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < Infinity)
      )
        return motionFailure("motion.trace", "range", t, "a representable wrist target",
          "The live trace exceeds the coordinate range.", [action, "path"]);
      return { success: true, value: {
        point, bend, reach: "exact", rotation: Q.multiply(live.value.rotation, relative), contact: offset,
        ...(touch && touch[0] <= t && t <= touch[1] ? { touch: true as const, limits } : {}),
      } };
    },
  } };
}
