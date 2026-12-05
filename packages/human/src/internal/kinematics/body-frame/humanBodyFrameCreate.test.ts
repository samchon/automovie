import type { IAutoMovieHumanBodyFrame, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanBodyFrameCreate } from "./humanBodyFrameCreate";

const TOLERANCE: number = 1e-9;

describe("humanBodyFrameCreate", () => {
  test("places the C7 skin behind and the perineum ahead of the ankles, both in proportion to stature", () => {
    const tall: IAutoMovieHumanBodyFrame.IOutput = humanBodyFrameCreate(measures(1800), 1);
    const short: IAutoMovieHumanBodyFrame.IOutput = humanBodyFrameCreate(measures(1500), 1);
    assert.ok(tall.cervicale < 0 && tall.perineum > 0);
    assert.ok(Math.abs(tall.cervicale / short.cervicale - 1.2) <= TOLERANCE);
    assert.ok(Math.abs(tall.perineum / short.perineum - 1.2) <= TOLERANCE);
  });

  test("multiplies both heights by the unit scale", () => {
    const millimetres: IAutoMovieHumanBodyFrame.IOutput = humanBodyFrameCreate(measures(1700), 1);
    const metres: IAutoMovieHumanBodyFrame.IOutput = humanBodyFrameCreate(measures(1700), 0.001);
    assert.ok(Math.abs(metres.cervicale - millimetres.cervicale / 1000) <= TOLERANCE);
    assert.ok(Math.abs(metres.perineum - millimetres.perineum / 1000) <= TOLERANCE);
  });
});

function measures(stature: number): IAutoMovieHumanBodyMeasures {
  return { stature } as IAutoMovieHumanBodyMeasures;
}
