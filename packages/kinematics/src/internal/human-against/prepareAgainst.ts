import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import { bladePoint } from "./bladePoint";
import { toolGrip } from "./toolGrip";

export function prepareAgainst(
  context: IGoalContext,
  target: Extract<Target, { type: "against" }>,
  performer: string,
  locators: readonly IStrikeLocator[],
): IAutoMovieResult<
  (instant: Reader.IInstant, owner: Reader.ISubject) => IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>,
  IAutoMovieCompilerFinding, null
> {
  const { against, part } = target;
  const path: string[] = ["against", against.performer, against.action, part];
  const matches = locators.filter(({ row }) =>
    row.performer === against.performer && row.action === against.action);
  const locator: IStrikeLocator | undefined = matches[0];
  if (performer === against.performer || !locator || matches.some(({ row }) => row !== locator.row))
    return motionFailure("motion.against", "reference", against.action,
      "one occurrence on another performer", "The referenced action is absent, ambiguous or self-directed.", path);
  const { tool, struck } = locator;
  let position: (instant: Reader.IInstant, owner: Reader.ISubject, left: boolean) => Vector | undefined;
  if (part === "wielded") {
    const grip = toolGrip(locator, context.custody ?? [], context.terminal);
    if (!tool || !grip) return motionFailure("motion.against", "reference", against.action,
      "one rigidly held tool at entry", "The action has no unambiguous tool attachment.", path);
    const point = bladePoint(context.props, tool, target.share);
    if (!point.success) return point;
    const { start, end } = grip.interval;
    position = (instant, _owner, left) => {
      const t: number = instant.filmSecond;
      if (!(left ? start < t && t <= end : start <= t && t < end) &&
          !(context.terminal === 0 && t === 0 && instant.side === undefined)) return undefined;
      const frame = context.props.carrier?.(tool.prop, undefined, instant);
      return frame && Rigid.preparePoint(frame)(point.value);
    };
  } else {
    if (!struck || (struck.type !== "site" && struck.type !== "link") ||
        struck.entity !== performer || (struck.type === "site" && (struck.along ?? 0) !== 0))
      return motionFailure("motion.against", "reference", against.action,
        "a strike at a named region of the requester", "The strike identifies no such region.", path);
    const name: string = struck.type === "site" ? struck.site : struck.link;
    // Blows of one occurrence on the same region leave no doubt about it.
    if (matches.some(({ struck: other }) => other !== struck && (other?.type !== struck.type ||
        other.entity !== performer || (other.type === "site" ? other.site : other.link) !== name ||
        (other.type === "site" && (other.along ?? 0) !== 0))))
      return motionFailure("motion.against", "reference", against.action, "one struck region",
        "The blows of the action land on different regions.", path);
    const rig = context.rigs.get(performer);
    const site = rig?.sites.get(name);
    const bone: Bone | undefined = site?.bone ?? (Object.hasOwn(Index, name) ? name as Bone : undefined);
    if (!bone && rig?.human) return motionFailure("motion.against", "reference", name,
      "a measured body region", "The human rig lacks the targeted region.", path);
    const windows = context.driven.get(performer)?.get(bone ?? name);
    position = (instant, owner, left) => {
      const t: number = instant.filmSecond;
      if (windows?.some(({ start, end }) => start === end ? t === start
        : left ? start < t && t <= end : start <= t && t < end)) return undefined;
      const joint = bone && owner.bones?.[Index[bone]];
      if (joint) {
        const local: Vector = site ? Rigid.preparePoint(Rigid.bone(joint))(site.frame.position) : joint.worldPosition;
        return Rigid.preparePoint(owner.root)(local);
      }
      if (rig?.human) return undefined;
      return owner.frames.find((frame) => frame.type === (struck.type === "site" ? "site" : "joint") &&
        frame.path.length === 1 && frame.path[0] === name)?.world.translation;
    };
  }
  // three.js 7817146e9 src/math/Spherical.js:115-131 and Quaternion.js:374-390.
  // test/unit/src/math/Spherical.tests.js:115-130 and Quaternion.tests.js:835-853.
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return { success: true, value(instant, owner) {
    const left: boolean = instant.side === "left" ||
      (instant.side === undefined && instant.filmSecond === context.terminal);
    const point: Vector | undefined = owner.id === performer ? position(instant, owner, left) : undefined;
    if (!point || !(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < Infinity))
      return motionFailure("motion.against", "reference", against.action, "an independent displayed material point",
        "The bound carrier cannot supply the point at this instant.", path);
    const forward: Vector = Q.rotateVector(owner.root.rotation, { x: 0, y: 0, z: 1 });
    if (!(Math.hypot(forward.x, forward.z) > 0)) return motionFailure("motion.against", "range", performer,
      "a floor heading", "The requesting performer faces vertically.", path);
    return { success: true, value: { position: { ...point }, rotation: yaw(V.heading(forward)) } };
  } };
}
