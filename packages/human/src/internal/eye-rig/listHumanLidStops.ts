import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import type { IHumanLidKeyRow } from "./IHumanLidKeyRow";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";
import { listHumanLidShares } from "./listHumanLidShares";

/**
 * Select the channel with the largest available excursion on each lid.
 * The closing stop is contact. Opening the upper lid runs the same way
 * in reverse. The channel may reach either stop before full strength.
 */
export function listHumanLidStops(
  side: "left" | "right",
  joints: readonly IHumanChannelMotion[],
  contact: number,
): readonly IHumanLidKeyRow[] {
  const suffix: string = side === "left" ? "Left" : "Right";
  const stops = new Map<string, number>();
  const shares = listHumanLidShares().map(([channel, law]) => {
    const name: string = channel + suffix;
    const turn = (lid: "Upper" | "Lower"): number =>
      joints.find((row) => row.channel === name && row.joint === side + lid + "Lid")?.flexion ?? 0;
    const upper: number = turn("Upper");
    const lower: number = -turn("Lower");
    const far: number = Math.max(Math.abs(upper), Math.abs(lower));
    const stop: number = far > contact ? contact / far : 1;
    stops.set(channel, stop);
    return [channel, {
      upper: law.upper === 0 ? 0 : upper * stop / contact,
      lower: law.lower === 0 ? 0 : lower * stop / contact,
    }] as const;
  });
  return listHumanLidKeyRows(shares).map(({ channel, lid, levels }) => ({
    channel,
    lid,
    levels: levels.map((level) => level * stops.get(channel)!),
  }));
}
