import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILeg } from "../leg-solving/ILeg";
import { addressKey } from "../staging-reading/addressKey";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { openedLocks } from "./openedLocks";

/** A hinge of an arm is locked while a cart, which drives 4 m in 4 s, is beyond the middle of its way. */
const LOCK: IAutoMovieStagingStatement = {
  type: "lock", id: "jams", during: spanOf(atMoment("begin"), atMoment("end")),
  coordinates: [{ body: "arm", of: "h0", axis: "turn" }],
  while: {
    type: "within", within: { least: 2 },
    measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
  },
};
const drive: IAutoMovieStaging = createDrive([LOCK]);
const { staging } = timeStaging({ ...drive, bodies: [...drive.bodies, placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)] });
const lock: string = addressKey(staging.statements.at(-1)!.address);
const change = (second: number, holds: boolean): ILeg["locks"][number] => ({ lock, second, holds, stays: false });

describe("The seconds in which a lock with a condition holds", (): void => {
  test("it holds between its changes, and the last one is open", (): void => {
    const number: number = staging.statements.length - 1;
    assert.deepEqual([...openedLocks(staging, [change(1, true), change(2, false), change(3, true)])], [
      [number, [{ start: 1, end: 2 }, { start: 3, end: Infinity }]],
    ]);
    assert.equal(openedLocks(staging, []).size, 0);
  });
});
