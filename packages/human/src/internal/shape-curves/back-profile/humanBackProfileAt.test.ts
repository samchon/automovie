import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanBackProfileAt } from "./humanBackProfileAt";
import { humanBackProfileOf } from "./humanBackProfileOf";

describe("humanBackProfileAt", () => {
  const measures: IAutoMovieHumanBodyMeasures = {
    sex: "female",
    stature: 1640,
    cervicaleHeight: 1390,
    kyphoticAngle: 54,
    lordoticAngle: 45,
  } as IAutoMovieHumanBodyMeasures;

  test("reads the back line's forward place at a height, zero at cervicale", () => {
    assert.equal(humanBackProfileAt(measures, 1390), 0);
    for (const height of [1450, 1300, 1150, 1000, 900])
      assert.equal(humanBackProfileAt(measures, height), humanBackProfileOf(measures).at(height)[0]);
  });
});
