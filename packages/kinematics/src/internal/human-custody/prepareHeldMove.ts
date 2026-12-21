import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { heldFrame } from "./heldFrame";
import { prepareHoldPath } from "./prepareHoldPath";

export function prepareHeldMove(
  context: ICustodyAction,
  hold: IHold,
  part: Extract<IHumanAction.Part, { type: "custodyMove" | "moveHeld" | "custodyShare" }>,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { times, row, rigs, base } = context;
  const { path, frame, orientation } = part.props;
  const first: number | undefined = path[0] && times.get(path[0].time);
  if (first === undefined) return motionFailure("motion.custody", "timing", hold.prop,
    "a named first pose", "The prop path has no bound opening key.");
  const start: number = part.type === "custodyShare" ? first : row.entry;
  const owner: Reader.ISubject | undefined = base(row.performer, { filmSecond: start });
  const entry: Frame | null | undefined = owner && heldFrame(hold, owner, start, rigs);
  if (!entry || !owner) return motionFailure("motion.custody", "reference", hold.prop,
    "a displayed grip at entry", "The prop's entered frame cannot be measured.");
  if (part.type !== "custodyShare") {
    const lead: Side | undefined = part.type === "moveHeld" ? part.held.side : part.props.lead;
    const support = part.props.support;
    const opposite: Side | undefined = part.type === "custodyMove" ? part.props.support?.side
      : support && hold.grips.find((g) => g.site === support.site)?.side;
    if ((part.type === "moveHeld" && part.held.performer !== row.performer) ||
        !hold.grips.some((g) => g.side !== opposite && (!lead || lead === g.side) && g.start <= start) ||
        (support && (!opposite || opposite === lead ||
          !hold.grips.some((g) => g.side === opposite && g.site === support.site && g.start <= first))))
      return motionFailure("motion.custody", "reference", hold.prop,
        "the entered lead and supporting grips", "A requested hand is not on the named handle.");
    if (part.props.turnsAbout || part.props.recourse?.length || part.props.upright ||
        (support && (support.freedom.type !== "fixed" || support.end !== undefined ||
          (support.start !== undefined && times.get(support.start) !== first))))
      return motionFailure("motion.custody", "service", hold.prop,
        "fixed grips for the complete move", "This move needs a changing grasp or a body solve.");
  }
  const relative: boolean = frame.type === "root" && (!frame.entity || frame.entity === row.performer);
  if (!relative && frame.type !== "world")
    return motionFailure("motion.custody", "service", frame.type,
      "a world or performer frame", "The path needs a separate moving carrier.");
  const entered: Frame = relative ? Rigid.prepareRelative(owner.root)(entry) : entry;
  const world = frame.type === "world" ? Rigid.prepareCompose(frame.transform) : undefined;
  const keys: IFrameKey[] = [];
  if (first > start) keys.push({ time: start, pose: entered });
  for (const key of path) {
    const time: number | undefined = times.get(key.time);
    if (time === undefined || time < start) return motionFailure("motion.custody", "timing", key.time,
      "a placed action instant", "The key is outside the held interval.");
    if (key.against) return motionFailure("motion.custody", "service", key.against.site,
      "a measured surface contact", "This key needs a contact offset.");
    let pose: Frame;
    if ("type" in key.pose) {
      const at = time === start ? owner : base(row.performer, { filmSecond: time });
      if (!at) return motionFailure("motion.custody", "reference", key.time,
        "a performer at the key", "The path frame cannot be read.");
      const result = context.resolve(key.pose, entry, hold.prop, at, time);
      if (!result.success) return result;
      pose = relative ? Rigid.prepareRelative(at.root)(result.value) : result.value;
    } else pose = world ? world(key.pose) : key.pose;
    const a = pose.rotation, b = entered.rotation;
    if (time === start && (pose.position.x !== entered.position.x || pose.position.y !== entered.position.y ||
        pose.position.z !== entered.position.z ||
        (!(a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w) &&
         !(a.x === -b.x && a.y === -b.y && a.z === -b.z && a.w === -b.w))))
      return motionFailure("motion.custody", "conflict", hold.prop, "a continuous entry pose",
        "The first key would teleport the held prop.");
    keys.push({ time, pose });
  }
  if (orientation === "upright" && (relative || keys.some(({ pose }) =>
      pose.rotation.x !== 0 || pose.rotation.z !== 0)))
    return motionFailure("motion.custody", "service", hold.prop,
      "level world keys", "These keys do not establish an upright path.");
  let carry: IHold["paths"][number]["carry"];
  if (part.type !== "custodyShare" && !part.props.support && hold.grips.length === 1 &&
      relative && keys.length >= 2 && keys[0]!.time < keys[1]!.time &&
      keys[1]!.time <= row.interval.end) {
    const grip = hold.grips[0]!;
    const rig = rigs.get(row.performer);
    const socket = rig?.sites.get(grip.side === "left" ? "gripLeft" : "gripRight");
    const fit = rig?.skeleton && rig.human ? prepareLimbFit(rig, `${grip.side}Arm`) : null;
    const elbow = Index[`${grip.side}LowerArm`];
    const closeOwner = base(row.performer, { filmSecond: keys[1]!.time, side: "left" });
    if (rig?.skeleton && socket && fit && owner.bones?.[elbow] && closeOwner?.bones?.[elbow]) {
      const parent = Rigid.prepareParent(socket.frame);
      const solveAt = (actor: Reader.ISubject, pose: Frame) => {
        const wrist = parent(Rigid.prepareCompose(Rigid.prepareCompose(actor.root)(pose))(grip.local));
        return fit(actor.root, actor.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] },
          actor.bones!, {
            point: wrist.position, rotation: wrist.rotation,
            bend: Rigid.preparePoint(actor.root)(actor.bones![elbow]!.worldPosition),
            reach: "exact", contact: socket.frame.position,
          }, row.action);
      };
      const opening = solveAt(owner, keys[0]!.pose);
      const closure = opening.success ? solveAt(closeOwner, keys[1]!.pose) : undefined;
      if (opening.success && closure?.success)
        carry = { start: keys[0]!.time, end: keys[1]!.time,
          opening: opening.value.pose, closure: closure.value.pose };
    }
  }
  return prepareHoldPath(hold, row, keys, relative, base, carry);
}
