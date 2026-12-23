import type { IAutoMovieProductionRoomTone } from "@automovie/interface";

import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import { prepareRoomToneBank } from "./prepareRoomToneBank";

/**
 * Prepare one bank for each distinct tilt among the beds, in bed order. Beds of
 * equal tilt read the same prepared bank, since a bank depends only on its tilt
 * and the rate.
 */
export function prepareRoomToneBanks(
  beds: readonly IAutoMovieProductionRoomTone[],
  rate: number,
): ReadonlyMap<number, IRoomTonePreparedBank> {
  return new Map(
    [
      ...new Set(
        beds.map(
          (bed: IAutoMovieProductionRoomTone): number => bed.tiltDbPerOctave,
        ),
      ),
    ].map((tilt: number): [number, IRoomTonePreparedBank] => [
      tilt,
      prepareRoomToneBank(tilt, rate),
    ]),
  );
}
