import type {
  IAutoMovieFormationLayout,
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionState,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleFormationMotion } from "./prepareSampleFormationMotion";

function state(x: number, facingOffsetDeg: number, lateral: number): IAutoMovieFormationMotionState {
  return { translation: { x, y: 0, z: 0 }, facingOffsetDeg, spacingScale: { lateral, depth: 1 } };
}

const COLUMN: IAutoMovieFormationLayout = { kind: "column", files: 1, ranks: 4, spacing: { lateral: 1, depth: 1 } };
const WEDGE: IAutoMovieFormationLayout = { kind: "wedge", depth: 2, spacing: { lateral: 1, depth: 1 } };

function cue(
  id: string,
  start: number,
  from: IAutoMovieFormationMotionState,
  to: IAutoMovieFormationMotionState,
  layout?: IAutoMovieFormationLayout,
): IAutoMovieFormationMotion {
  return {
    id,
    formation: "unit",
    action: "advance",
    start,
    end: start + 2,
    from,
    to,
    easing: "linear",
    ...(layout === undefined ? {} : { layout }),
  };
}

describe("prepareSampleFormationMotion", () => {
  const advance = cue("advance", 0, state(0, 0, 1), state(4, 90, 2));
  const column = cue("column", 3, state(4, 90, 2), state(4, 90, 2), COLUMN);
  const wedge = cue("wedge", 6, state(4, 90, 2), state(4, 90, 2), WEDGE);
  const other: IAutoMovieFormationMotion = { ...advance, id: "flank", formation: "flank", to: state(-9, 0, 1) };
  const read = prepareSampleFormationMotion([wedge, other, column, advance], "unit");

  test("reads rest before the first cue", () => {
    assert.deepEqual(read(-1), {
      translation: { x: 0, y: 0, z: 0 },
      facingOffsetDeg: 0,
      spacingScale: { lateral: 1, depth: 1 },
      reform: null,
    });
  });

  test("blends translation, facing and spacing through a cue and holds its end", () => {
    assert.deepEqual(read(1), {
      translation: { x: 2, y: 0, z: 0 },
      facingOffsetDeg: 45,
      spacingScale: { lateral: 1.5, depth: 1 },
      reform: null,
    });
    assert.deepEqual(read(2.5), { ...state(4, 90, 2), reform: null });
  });

  test("reports a layout cue's reform progress and its arrangement index", () => {
    assert.deepEqual(read(4).reform, { layout: COLUMN, progress: 0.5 });
    assert.deepEqual(read.sample(4).arrangement, { index: 0, progress: 0.5 });
    assert.deepEqual(read(5.5).reform, { layout: COLUMN, progress: 1 });
    assert.deepEqual(read.sample(5.5).arrangement, { index: 0, progress: 1 });
  });

  test("reforms a later layout from the one before it", () => {
    assert.deepEqual(read(7).reform, { fromLayout: COLUMN, layout: WEDGE, progress: 0.5 });
    assert.deepEqual(read.sample(7).arrangement, { index: 1, progress: 0.5 });
    assert.equal(read.sample(0.5).arrangement, null);
  });
});
