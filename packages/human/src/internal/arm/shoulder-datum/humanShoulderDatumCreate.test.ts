import type { IAutoMovieHumanLimbRest } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanShoulderDatumCreate } from "./humanShoulderDatumCreate";

const TOLERANCE: number = 1e-12;

describe("humanShoulderDatumCreate", () => {
  test("puts the acromion at its height and half the biacromial breadth out by default", () => {
    const datum: IAutoMovieHumanLimbRest.IShoulder = humanShoulderDatumCreate(
      { acromion: 1420, biacromial: 380, scale: 1 },
      1700,
      [0, 1450, 0],
    );
    assert.equal(datum.shoulder[1], 1420);
    assert.equal(datum.shoulder[2], 190);
  });

  test("takes an explicit half breadth over the biacromial default", () => {
    const datum: IAutoMovieHumanLimbRest.IShoulder = humanShoulderDatumCreate(
      { acromion: 1420, biacromial: 380, scale: 1 },
      1700,
      [0, 1450, 0],
      175,
    );
    assert.equal(datum.shoulder[2], 175);
  });

  test("places the acromion's forward offset in proportion to stature", () => {
    const short: IAutoMovieHumanLimbRest.IShoulder = humanShoulderDatumCreate(
      { acromion: 1300, biacromial: 360, scale: 1 },
      1000,
      [0, 1330, 0],
    );
    const tall: IAutoMovieHumanLimbRest.IShoulder = humanShoulderDatumCreate(
      { acromion: 1300, biacromial: 360, scale: 1 },
      2000,
      [0, 1330, 0],
    );
    assert.ok(Math.abs(tall.shoulder[0] - 2 * short.shoulder[0]) <= TOLERANCE);
  });
});
