import type { IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import { orderKept } from "./orderKept";

/** The box goes to a place in a frame after two seconds. */
const reaches: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("half"), onBody("box"), { x: 1, y: 0, z: 1 });

describe("The order of the poses from which something is kept", (): void => {
  test("nothing has to be known first where nothing is kept", (): void => {
    assert.deepEqual(orderKept(timeStaging(createDrive([reaches]))), { success: true, value: [] });
  });
});
