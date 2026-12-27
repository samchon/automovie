import { HUMAN_LID_KEYS } from "./HUMAN_LID_KEYS";
import type { IHumanLidKeyRow } from "./IHumanLidKeyRow";
import { listHumanLidShares } from "./listHumanLidShares";

/**
 * Lay the keys of the lids out from the motions that carry them.
 *
 * A corrective is driven by the angle of its lid, so one channel serves every
 * other one that moves the same lid the same way. It is the one that moves it
 * farthest.
 */
export function listHumanLidKeyRows(
  motions: ReturnType<typeof listHumanLidShares> = listHumanLidShares(),
): readonly IHumanLidKeyRow[] {
  const rows: IHumanLidKeyRow[] = [];
  for (const lid of ["upper", "lower"] as const)
    for (const way of [1, -1] as const) {
      let farthest: IHumanLidKeyRow["channel"] | undefined;
      let most: number = 0;
      for (const [channel, shares] of motions)
        if (way * shares[lid] > most) {
          most = way * shares[lid];
          farthest = channel;
        }
      if (farthest === undefined) continue;
      const count: number = Math.max(
        HUMAN_LID_KEYS.least,
        Math.ceil(most / HUMAN_LID_KEYS.step),
      );
      rows.push({
        channel: farthest,
        lid,
        levels: Array.from(
          { length: count },
          (_: unknown, n: number): number => (n + 1) / count,
        ),
      });
    }
  return rows;
}
