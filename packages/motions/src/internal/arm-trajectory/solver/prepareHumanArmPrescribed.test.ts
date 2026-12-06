import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import { prepareHumanArmPrescribed } from "./prepareHumanArmPrescribed";

const FREE: ISite = { point: { x: 0, y: 1, z: 0.3 }, contact: { x: 0, y: 0, z: 0 }, disc: 0 };
const ASKED: ISite = { ...FREE, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const RIDDEN: ISite = { ...ASKED, on: { arm: 1, owner: "lower", point: { x: 0, y: 0, z: 0 } } };

describe("prepareHumanArmPrescribed", () => {
  test("prescribes a frame where every arm's site asks its attitude on nothing another arm moves", () => {
    const read = prepareHumanArmPrescribed({
      n: 5,
      sites: [
        [undefined, ASKED, ASKED, FREE, ASKED],
        [undefined, ASKED, undefined, ASKED, RIDDEN],
      ],
    });
    assert.deepStrictEqual([0, 1, 2, 3, 4].map(read), [false, true, false, false, false]);
  });

  test("reads no frame past the grid as prescribed", () => {
    const read = prepareHumanArmPrescribed({ n: 1, sites: [[ASKED]] });
    assert.deepStrictEqual([read(0), read(1), read(-1)], [true, false, false]);
  });
});
