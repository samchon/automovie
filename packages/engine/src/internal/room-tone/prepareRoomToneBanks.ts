import type { IAutoMovieProductionRoomTone } from "@automovie/interface";

import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import { prepareRoomToneBank } from "./prepareRoomToneBank";
import { roomToneBankPower } from "./roomToneBankPower";

/**
 * Prepare one bank and its power for each distinct tilt among the beds, in
 * bed order. Beds of equal tilt read the same prepared bank, since a bank
 * depends only on its tilt and the rate.
 */
export function prepareRoomToneBanks(
  beds: readonly IAutoMovieProductionRoomTone[],
  rate: number,
): ReadonlyMap<number, IRoomTonePreparedBank> {
  const banks: Map<number, IRoomTonePreparedBank> = new Map();
  for (const tilt of new Set(
    beds.map((bed: IAutoMovieProductionRoomTone): number => bed.tiltDbPerOctave),
  )) {
    const bands: IRoomTonePreparedBank["bands"] = prepareRoomToneBank(
      tilt,
      rate,
    );
    banks.set(tilt, { bands, power: roomToneBankPower(bands) });
  }
  return banks;
}
