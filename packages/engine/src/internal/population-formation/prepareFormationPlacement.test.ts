import type { IAutoMovieFormationPlacement, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFormationPlacement } from "./prepareFormationPlacement";

const LINE: IAutoMovieFormationPlacement["layout"] = {
  kind: "line",
  files: 2,
  ranks: 1,
  spacing: { lateral: 2, depth: 1 },
};
const COLUMN: IAutoMovieFormationPlacement["layout"] = {
  kind: "column",
  files: 1,
  ranks: 2,
  spacing: { lateral: 1, depth: 4 },
};

function placement(blocks?: IAutoMovieFormationPlacement["blocks"]): IAutoMovieFormationPlacement {
  return {
    id: "unit",
    count: 2,
    layout: LINE,
    ...(blocks === undefined ? {} : { blocks }),
    seed: 1,
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
  };
}

const flat = (point: { x: number; z: number }): IAutoMovieVector3 => ({ x: point.x, y: 0, z: point.z });

describe("prepareFormationPlacement", () => {
  test("blends from the layout to the reform's by its progress", () => {
    const place = prepareFormationPlacement(placement(), flat);
    // Slot 1: line point (1, 0), column point (0, 4).
    assert.deepEqual(place(1), { x: 1, y: 0, z: 0 });
    assert.deepEqual(place(1, { layout: COLUMN, progress: 0.5 }), { x: 0.5, y: 0, z: 2 });
    assert.deepEqual(place(1, { layout: COLUMN, progress: 1 }), { x: 0, y: 0, z: 4 });
    // A reform's own start layout replaces the design's.
    assert.deepEqual(
      place(1, { fromLayout: COLUMN, layout: COLUMN, progress: 0.25 }),
      { x: 0, y: 0, z: 4 },
    );
  });

  test("places blocked slots by their block and ignores a reform", () => {
    const place = prepareFormationPlacement(
      placement([{ count: 2, layout: COLUMN, offset: { lateral: 3, depth: 0 } }]),
      flat,
    );
    assert.deepEqual(place(1), { x: 3, y: 0, z: 4 });
    assert.deepEqual(place(1, { layout: LINE, progress: 1 }), { x: 3, y: 0, z: 4 });
  });

  test("refuses a slot outside the formation before placing it", () => {
    let placed: number = 0;
    const place = prepareFormationPlacement(placement(), (point) => {
      ++placed;
      return flat(point);
    });
    assert.throws(() => place(2), RangeError);
    assert.equal(placed, 0);
  });
});
