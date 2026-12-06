import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanConicReliefTwin } from "./humanConicReliefTwin";

describe("twin", () => {
  const original: IAutoMovieLoftRelief = {
    name: "ridge",
    stations: { start: 0, end: 10 },
    phases: { start: -0.5, end: 0.5 },
    axis: [1, 0, 0],
    turn: [0, 0, 1],
    rows: 7,
    columns: 7,
    heights: Array.from({ length: 49 }, (_, index) =>
      index === 23 ? 1 : index === 24 ? 2 : 0,
    ),
  };
  const opposite: Omit<IAutoMovieHumanConicRelief.ITwin, "twin"> = {
    name: "opposite ridge",
    phases: { start: -0.5, end: 0.5 },
    axis: [1, 0, 0],
    turn: [0, 0, -1],
  };

  test("reverses each row and owns the resulting height field", () => {
    const expected = new Array<number>(49).fill(0);
    expected[24] = 2;
    expected[25] = 1;
    const reflected = humanConicReliefTwin(original, opposite);
    assert.deepEqual([...reflected.heights], expected);
    assert.notEqual(reflected.heights, original.heights);
    assert.equal(reflected.stations, original.stations);
    assert.equal(reflected.phases, opposite.phases);
    assert.equal(original.heights[23], 1);
    assert.equal(original.heights[25], 0);
  });

  test("refuses direction fields, station maps and mismatched cast turns", () => {
    assert.throws(
      () =>
        humanConicReliefTwin(
          { ...original, bearing: { turn: new Array<number>(49).fill(0) } },
          opposite,
        ),
      /carries a direction field/,
    );
    assert.throws(
      () => humanConicReliefTwin({ ...original, shift: [0, 0] }, opposite),
      /carries a station map/,
    );
    assert.throws(
      () =>
        humanConicReliefTwin(original, {
          name: opposite.name,
          phases: opposite.phases,
          axis: opposite.axis,
        }),
      /do not both turn their cast/,
    );
  });
});
