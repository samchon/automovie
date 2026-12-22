import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IStrikeCover } from "./IStrikeCover";
import { partSpan } from "./partSpan";

type Strike = Extract<IHumanAction.Part, { type: "strike" }>;

const UP: Vector = { x: 0, y: 1, z: 0 };

/** The body that a target belongs to. */
function targetOwner(target: Target): string | undefined {
  if (target.type === "surfacePatch") {
    if ("type" in target.of) return targetOwner(target.of);
    return target.of.kind === "person" ? target.of.subject : undefined;
  }
  if (target.type === "site" || target.type === "root" || target.type === "link") return target.entity;
  return target.type === "offset" || target.type === "proportional" || target.type === "extended"
    ? targetOwner(target.of) : undefined;
}

/**
 * Place each offered forearm against the blow that comes at its performer.
 *
 * The forearm lies on the struck region with its own thickness, its outer pad
 * towards the striking shoulder, and the blow lands on that pad. A limb that its
 * own action drives needs no place here: whatever it meets stops it in the solve.
 */
export function prepareCovers(
  humans: readonly IHumanAction[],
  context: IGoalContext,
): ReadonlyMap<IHumanAction, prepareCovers.IOffer> {
  const offers = new Map<IHumanAction, prepareCovers.IOffer>();
  for (const human of humans) {
    if (!context.actors.has(human.row.performer)) continue;
    const errors: IAutoMovieCompilerFinding[] = [];
    const guards: prepareCovers.IGuard[] = [];
    for (const part of human.parts) {
      if (part.type !== "offerLimb") continue;
      const guard = prepareGuard(humans, context, human, part);
      if (!guard.success) errors.push(...guard.errors);
      else if (guard.value) guards.push(guard.value);
    }
    if (errors.length || guards.length) offers.set(human, { guards, errors });
  }
  return offers;
}

export namespace prepareCovers {
  /** What one action offers, and why it cannot. */
  export interface IOffer {
    readonly guards: readonly IGuard[];
    readonly errors: readonly IAutoMovieCompilerFinding[];
  }
  /** A forearm that is held against one blow. */
  export interface IGuard {
    readonly pin: IBodyPin;
    /** The action whose blow the forearm meets, and that blow. */
    readonly striker: IHumanAction;
    readonly blow: IHumanAction.Part;
    readonly cover: IStrikeCover;
  }
}

/** Place one offered forearm, or nothing where no blow comes at it. */
function prepareGuard(
  humans: readonly IHumanAction[],
  context: IGoalContext,
  { row, parts }: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "offerLimb" }>,
): IAutoMovieResult<prepareCovers.IGuard | null, IAutoMovieCompilerFinding, null> {
  const { limb } = part.props;
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start = times.get(part.props.start);
  const end = times.get(part.props.end);
  if (start === undefined || end === undefined || start >= end)
    return motionFailure("motion.strike", "timing", part.props.end,
      "an offer window closing after it opens", "The offered limb has an invalid window.",
      [row.action, "offerLimb"]);
  if (!limb.endsWith("Arm")) return { success: true, value: null };
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  if (parts.some((other) => (other.type === "reachArm" && other.props.side === side) ||
      ((other.type === "strike" || other.type === "reachStrike") && other.props.limb === limb)))
    return { success: true, value: null };
  const blow = incoming(humans, row.performer, start, end);
  if (!blow) return { success: true, value: null };
  const { contact } = blow;
  const instant: Reader.IInstant = { filmSecond: contact, side: "left" };
  const actor = context.base(row.performer, instant);
  const attacker = context.base(blow.striker.row.performer, instant);
  const rig = context.rigs.get(row.performer);
  const pad = rig?.sites.get(side === "left" ? "forearmLeft" : "forearmRight");
  if (!actor || !attacker || !rig || !pad)
    return motionFailure("motion.strike", "reference", limb, "a measured forearm and two placed performers",
      "The offered forearm has no surface to meet the blow.", [row.action, limb]);
  const struck = goalFrame(context, blow.part.props.target, instant, actor);
  if (!struck.success) return struck;
  const thickness = partSpan(rig, pad.bone, Q.rotateVector(pad.frame.rotation, UP));
  if (thickness === null)
    return motionFailure("motion.strike", "reference", pad.bone, "the solids of the forearm",
      "The offered forearm has no measured thickness.", [row.action, limb]);
  const shoulder = attacker.bones?.[Index[
    blow.part.props.limb?.startsWith("left") ? "leftUpperArm" : "rightUpperArm"]];
  const source: Vector = shoulder
    ? Rigid.preparePoint(attacker.root)(shoulder.worldPosition) : attacker.root.position;
  const line: Vector = V.normalize(V.subtract(source, struck.value.position));
  const lower = actor.bones?.[Index[pad.bone]];
  const beneath: Frame["rotation"] = Q.multiply(actor.root.rotation,
    lower ? Q.multiply(lower.worldRotation, pad.frame.rotation) : pad.frame.rotation);
  // The least turn that faces the pad to the blow. The solve may still turn
  // the forearm about that line.
  const guard: Frame = {
    position: V.addScaled(struck.value.position, line, thickness),
    rotation: Q.multiply(Rotation.shortestArcBetween(Q.rotateVector(beneath, UP), line), beneath),
  };
  return { success: true, value: {
    pin: guardPin(context, row, rig, side, start, end, contact, guard), striker: blow.striker, blow: blow.part,
    cover: { frame: guard, mount: { performer: row.performer, bone: pad.bone } },
  } };
}

/** The blow that comes at a performer in a window, the first to land. */
function incoming(
  humans: readonly IHumanAction[], performer: string, start: number, end: number,
): { striker: IHumanAction; part: Strike; contact: number } | undefined {
  let first: { striker: IHumanAction; part: Strike; contact: number } | undefined;
  for (const striker of humans) {
    const { row, parts } = striker;
    if (row.performer === performer) continue;
    for (const part of parts) {
      if (part.type !== "strike" || (part.props.outcome.type !== "stop" && part.props.outcome.type !== "land") ||
          targetOwner(part.props.target) !== performer) continue;
      const contact = row.instants.find(({ name }) => name === part.props.time)?.filmSecond;
      if (contact !== undefined && start <= contact && contact <= end && (!first || contact < first.contact))
        first = { striker, part, contact };
    }
  }
  return first;
}

/** The pad of a forearm raised to its guard, held over the window and lowered again. */
function guardPin(
  context: IGoalContext, row: Reader.IAction, rig: NonNullable<ReturnType<IGoalContext["rigs"]["get"]>>,
  side: AutoMovieHumanSide, start: number, end: number, contact: number, guard: Frame,
): IBodyPin {
  const name = side === "left" ? "forearmLeft" : "forearmRight";
  const { bone, frame: local } = rig.sites.get(name)!;
  // The arm rises from the last declared instant before the window.
  let raise: number = row.entry;
  for (const { filmSecond } of row.instants) if (filmSecond < start && filmSecond > raise) raise = filmSecond;
  const lowered: number = row.interval.end;
  const { share } = Sampling.prepareMinimumJerk();
  const spin = [{ type: "turn", axis: Q.rotateVector(local.rotation, UP), point: local.position, least: -180, most: 180 }] as const;
  return { performer: row.performer, action: row.action, bone, local, start: raise, end: lowered,
    at(instant) {
      const t: number = instant.filmSecond;
      const owner = context.base(row.performer, instant);
      const site = owner?.bones && rigSite(rig, owner.bones, name);
      if (!owner || !site || t < raise || t > lowered) return null;
      const u: number = t < start ? share((t - raise) / (start - raise))
        : t > end ? share((lowered - t) / (lowered - end)) : 1;
      const rest: Frame = Rigid.prepareCompose(owner.root)(site);
      return {
        position: V.prepareLerp(rest.position, guard.position)(u),
        rotation: Q.prepareSlerp(rest.rotation, guard.rotation)(u),
        reach: t === contact ? "exact" : "along",
        terms: { free: [{ id: `${row.action}:${bone}:guard`, share: u, motions: spin }], span: null, on: null },
      };
    } };
}
