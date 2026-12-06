import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bandsScenicShip } from "./bandsScenicShip";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

describe("bandsScenicShip", (): void => {
  const bands = bandsScenicShip({ dimensions: [20, 5, 1, 0.8, 10000], stern: 0.5, source: "a reference vessel" });

  test("spreads the hull's length, draft and freeboard 10 percent and its beam 6 percent each way", (): void => {
    near(bands.length.minimum, 18);
    near(bands.length.maximum, 22);
    near(bands.beam.minimum, 4.7);
    near(bands.beam.maximum, 5.3);
    near(bands.draft.minimum, 0.9);
    near(bands.draft.maximum, 1.1);
    near(bands.freeboard.minimum, 0.72);
    near(bands.freeboard.maximum, 0.88);
  });

  test("spreads the mass a quarter each way", (): void => {
    near(bands.mass.minimum, 7500);
    near(bands.mass.maximum, 12500);
  });

  test("cites the reference vessel for every band and marks each provisional", (): void => {
    for (const band of Object.values(bands)) {
      assert.equal(band.source, "a reference vessel");
      assert.equal(band.provisional, true);
    }
  });
});
