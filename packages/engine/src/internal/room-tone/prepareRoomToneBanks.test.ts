import type { IAutoMovieProductionRoomTone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import { prepareRoomToneBank } from "./prepareRoomToneBank";
import { prepareRoomToneBanks } from "./prepareRoomToneBanks";
import { roomToneBankPower } from "./roomToneBankPower";

const RATE: number = 48_000;

/** A bed whose tilt getter counts its reads. */
function bed(id: string, tilt: number, reads: { count: number }): IAutoMovieProductionRoomTone {
  return {
    id,
    startFrame: 0,
    endFrame: 1,
    levelDbfs: -20,
    get tiltDbPerOctave(): number {
      ++reads.count;
      return tilt;
    },
    seed: 1,
  };
}

describe("prepareRoomToneBanks", (): void => {
  test("prepares one bank per distinct tilt, which beds of that tilt share", (): void => {
    const reads: { count: number } = { count: 0 };
    const banks: ReadonlyMap<number, IRoomTonePreparedBank> = prepareRoomToneBanks(
      [bed("a", -3, reads), bed("b", 0, reads), bed("c", -3, reads)],
      RATE,
    );
    assert.deepEqual([...banks.keys()], [-3, 0]);
    // Grouping reads each bed's tilt once; the map holds 2 banks for 3 beds.
    assert.equal(reads.count, 3);
  });

  test("each prepared bank equals a fresh preparation of its tilt, with its power", (): void => {
    const banks: ReadonlyMap<number, IRoomTonePreparedBank> = prepareRoomToneBanks(
      [bed("a", -1.5, { count: 0 })],
      RATE,
    );
    const prepared: IRoomTonePreparedBank = banks.get(-1.5)!;
    assert.deepEqual(prepared.bands, prepareRoomToneBank(-1.5, RATE));
    assert.equal(prepared.power, roomToneBankPower(prepared.bands));
  });
});
