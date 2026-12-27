import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import type { HumanLidMotion } from "./HumanLidMotion";
import type { IHumanLidKeyRow } from "./IHumanLidKeyRow";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";

/**
 * Every motion that carries one eye's lids: the channels of the law that this person
 * moves, then the ways of the gaze.
 *
 * @param eye The eye.
 * @param joints How the channels turn the lids and the eyes of this person.
 * @param rows Channels selected for each direction of the lids on this eye.
 */
export function listHumanLidMotions(
  eye: "leftEye" | "rightEye",
  joints: readonly IHumanChannelMotion[],
  rows: readonly IHumanLidKeyRow[] = listHumanLidKeyRows(),
): readonly HumanLidMotion[] {
  const suffix: string = HUMAN_JOINT_TABLE.get(eye)?.side === "left"
    ? "Left"
    : "Right";
  const motions: Map<string, HumanLidMotion> = new Map();
  for (const { channel, lid } of rows) {
    const name: string = `${channel}${suffix}`;
    const own: IHumanChannelMotion | undefined = joints.find(
      (row): boolean => row.channel === name,
    );
    if (own && !motions.has(name))
      motions.set(name, { name, lid, ...(own.yields !== undefined && { yields: own.yields }) });
  }
  for (const { channel, joint, flexion, twist } of joints)
    if (joint === eye && (flexion !== 0 || twist !== 0))
      motions.set(channel, flexion !== 0
        ? { name: channel, axis: "flexion", angle: flexion }
        : { name: channel, axis: "twist", angle: twist });
  return [...motions.values()];
}
