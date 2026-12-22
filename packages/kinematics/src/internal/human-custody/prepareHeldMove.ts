import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareCarryPath } from "../carry-path/prepareCarryPath";
import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { heldFrame } from "./heldFrame";
import { prepareHoldPath } from "./prepareHoldPath";
import { regripEntered } from "./regripEntered";

/** Move a held prop through its authored keys. Each key is met, and the way between them is only passed near. */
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
  const ownBodyFrame = (frame.type === "site" || frame.type === "link") &&
    (!frame.entity || frame.entity === row.performer);
  const relative: boolean = (frame.type === "root" && (!frame.entity || frame.entity === row.performer)) || ownBodyFrame;
  /** The keys belong to something else that moves, and the prop follows it between them. */
  const follows: boolean = !relative && frame.type !== "world";
  const parent = follows ? context.resolve(frame, entry, hold.prop, owner, start) : null;
  if (parent && !parent.success) return parent;
  const entered: Frame = relative ? Rigid.prepareRelative(owner.root)(entry)
    : parent ? Rigid.prepareRelative(parent.value)(entry) : entry;
  const world = frame.type === "world" ? Rigid.prepareCompose(frame.transform) : undefined;
  const keys: IFrameKey[] = [];
  const kept: IAutoMovieMotionInterval[] = [];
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
      const carrying = follows ? context.resolve(frame, entry, hold.prop, at, time) : null;
      if (carrying && !carrying.success) return carrying;
      pose = relative ? Rigid.prepareRelative(at.root)(result.value)
        : carrying ? Rigid.prepareRelative(carrying.value)(result.value) : result.value;
    } else if (ownBodyFrame) {
      const at = time === start ? owner : base(row.performer, { filmSecond: time });
      if (!at) return motionFailure("motion.custody", "reference", key.time,
        "a performer at the key", "The path frame cannot be read.");
      const ref = context.resolve(frame, entry, hold.prop, at, time);
      if (!ref.success) return ref;
      pose = Rigid.prepareRelative(at.root)(Rigid.prepareCompose(ref.value)(key.pose));
    } else pose = world ? world(key.pose) : key.pose;
    const a = pose.rotation, b = entered.rotation;
    if (time === start && (pose.position.x !== entered.position.x || pose.position.y !== entered.position.y ||
        pose.position.z !== entered.position.z ||
        (!(a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w) &&
         !(a.x === -b.x && a.y === -b.y && a.z === -b.z && a.w === -b.w))))
      return motionFailure("motion.custody", "conflict", hold.prop, "a continuous entry pose",
        "The first key would teleport the held prop.");
    keys.push({ time, pose });
    kept.push({ start: time, end: time });
  }
  if (orientation === "upright" && (relative || follows || keys.some(({ pose }) =>
      pose.rotation.x !== 0 || pose.rotation.z !== 0)))
    return motionFailure("motion.custody", "service", hold.prop,
      "level world keys", "These keys do not establish an upright path.");
  if (first > start) {
    const placed = keys.slice(1).flatMap((key): IFrameKey[] => {
      if (!relative && !follows) return [key];
      const at = base(row.performer, { filmSecond: key.time });
      const carrying = follows && at ? context.resolve(frame, entry, hold.prop, at, key.time) : null;
      const root: Frame | null | undefined = follows ? carrying?.value : at?.root;
      return root ? [{ time: key.time, pose: Rigid.prepareCompose(root)(key.pose) }] : [];
    });
    const regripped = regripEntered(context, hold, owner, placed);
    if (!regripped.success) return regripped;
    const taken: Frame | null = regripped.value ? heldFrame(hold, owner, start, rigs) : null;
    if (taken) keys[0] = { time: start, pose: relative ? Rigid.prepareRelative(owner.root)(taken)
      : parent ? Rigid.prepareRelative(parent.value)(taken) : taken };
  }
  if (follows) return prepareCarryPath(context, hold, frame, entry, keys, kept, context.mount?.(frame, start) ?? undefined);
  return prepareHoldPath(hold, row, keys, relative, base, kept);
}
