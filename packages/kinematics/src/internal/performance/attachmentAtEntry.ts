import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { prepareAddSequence } from "../human-action/prepareAddSequence";
import { prepareTrunk } from "../human-action/prepareTrunk";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IClockAttachment } from "./IClockAttachment";
import type { IPerformanceCall } from "./IPerformanceCall";
import { rigSite } from "./retainedRigs";

/** Project an entered attachment, or the mark where its holder just left it. */
export function attachmentAtEntry(
  attachment: IClockAttachment,
  call: IPerformanceCall,
  selection: IHumanSelection,
  /** Mounted props already on this chain. */
  chain: readonly string[] = [],
): Frame | undefined {
  const { hold, id } = attachment;
  if (hold.type === "fitted") return undefined;
  if (hold.type === "mounted") {
    // Any earlier action could have taken the prop from its mount.
    if (selection.start !== 0 || chain.includes(id)) return undefined;
    const owner = call.facts?.attachments?.find(
      (item) => item.id === hold.prop,
    );
    let socket: Frame | undefined;
    if (owner) {
      const local = owner.sites.find((item) => item.id === hold.site);
      const root = local &&
        attachmentAtEntry(owner, call, selection, [...chain, id]);
      socket = root && Rigid.prepareCompose(root)(local!.frame);
    } else socket =
      call.facts?.targets?.find((item) => item.id === hold.prop && item.site === hold.site)?.frame;
    return socket && Rigid.prepareCompose(socket)(hold.frame);
  }
  const { subject } = hold;
  const history = selection.previous.filter(
    ({ row }) => row.performer === subject && row.entry < selection.start,
  );
  const last = history.at(-1);
  if (last && last.row.interval.end <= selection.start) {
    for (const part of last.parts) if (
      part.type === "custodyPlace" &&
      part.props.prop === id
    ) {
      const { target, time, via } = part.props;
      if (target.type !== "rest" || target.on.type !== "world" ||
          !last.row.instants.some((item) => item.name === time && item.filmSecond <= last.row.interval.end)) return;
      if (!via) return target.on.transform;
      const local = attachment.sites.find((item) => item.id === via);
      return local && Rigid.prepareParent(local.frame)(target.on.transform);
    }
  }
  if (subject !== call.performer) return;
  const body = call.bar?.();
  const root = selection.entry?.(subject);
  if (!body?.rig.resolve || !body.rig.skeleton || !root) return;
  const joints = new Map(body.joints.map((joint) => [joint.bone, joint]));
  for (const { row, parts } of history) {
    if (row.overlay !== null || row.interval.end > selection.start) return;
    // Reuse the same additive channel curve as playback. A driven hand
    // needs its own fitted exit and cannot use an unmodified opening grip.
    if (parts.some((part) => part.type !== "entered" && part.type !== "enteredStanding" &&
        part.type !== "standingEntry" && part.type !== "custodyCarry" && part.type !== "add")) return;
    const add = parts.find((part) => part.type === "add");
    if (!add) continue;
    const times = new Map(
      row.instants.map((item) => [item.name, item.filmSecond]),
    );
    const entered = [...joints.values()];
    const curve = prepareAddSequence(parts, times, root, entered, body.rig)
      ?? prepareTrunk(add, times, root, entered, body.rig);
    if (!curve.success) return;
    for (const joint of curve.value.read(row.interval.end, true).joints)
      joints.set(joint.bone, joint);
  }
  const bones = body.rig.resolve({
    skeleton: body.rig.skeleton.id,
    root: null,
    joints: [...joints.values()],
  });
  const place = Rigid.prepareCompose(root);
  if (hold.type === "worn") {
    const bone = rigSite(body.rig, bones, hold.bone);
    return bone && Rigid.prepareCompose(place(bone))(hold.frame);
  }
  const hand = rigSite(
    body.rig,
    bones,
    hold.side === "left" ? "gripLeft" : "gripRight",
  );
  return hand && Rigid.prepareParent(hold.frame)(place(hand));
}
