import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePopulationLayout,
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionState,
} from "@automovie/interface";

import { watchMath } from "../test/watchMath";
import { prepareSampleFormationMotion } from "./prepareSampleFormationMotion";

function state(x: number, facingOffsetDeg: number, lateral: number): IAutoMovieFormationMotionState {
  return { translation: { x, y: 0, z: 0 }, facingOffsetDeg, spacingScale: { lateral, depth: 1 } };
}

const COLUMN: IAutoMoviePopulationLayout = { kind: "grid", order: "columns", rows: 4, columns: 1, spacing: { x: 1, z: 1 } };
const ARC: IAutoMoviePopulationLayout = { kind: "path", along: { radius: 4, from: -45, to: 45 } };

function cue(
  id: string,
  start: number,
  from: IAutoMovieFormationMotionState,
  to: IAutoMovieFormationMotionState,
  layout?: IAutoMoviePopulationLayout,
): IAutoMovieFormationMotion {
  return {
    id,
    formation: "unit",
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
  const arc = cue("arc", 6, state(4, 90, 2), state(4, 90, 2), ARC);
  const other: IAutoMovieFormationMotion = { ...advance, id: "flank", formation: "flank", to: state(-9, 0, 1) };
  const read = prepareSampleFormationMotion([arc, other, column, advance], "unit");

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
    assert.deepEqual(read(7).reform, { fromLayout: COLUMN, layout: ARC, progress: 0.5 });
    assert.deepEqual(read.sample(7).arrangement, { index: 1, progress: 0.5 });
    assert.equal(read.sample(0.5).arrangement, null);
  });

  test("holds each cue back until all before it have passed", () => {
    const go = (
      id: string, start: number, end: number, from: number, to: number, easing: IAutoMovieFormationMotion["easing"],
    ): IAutoMovieFormationMotion => ({ id, formation: "unit", start, end, easing, from: state(from, 0, 1), to: state(to, 0, 1) });
    // The step and the last cue start together, and the id puts the step first.
    const x = prepareSampleFormationMotion(
      [go("c", 2, 3, 8, 10, "easeIn"), go("b", 2, 4, 4, 8, "step"), go("a", 0, 2, 0, 4, "linear"), go("d", 6, 8, 10, 18, "easeIn")],
      "unit",
    );
    for (const [t, want] of [
      [-1, 0], [0, 0], [1, 2], [2, 4], [3, 4],
      // The step ends, and the cue under it has already ended.
      [4, 10], [6, 10], [7, 12], [8, 18], [9, 18],
    ] as const)
      assert.equal(x(t).translation.x, want, `at ${t}`);
  });

  test("answers the motion and the arrangement of a second with one search", () => {
    const layouts: readonly IAutoMoviePopulationLayout[] = [COLUMN, ARC];
    for (const count of [16, 32]) {
      const motion = prepareSampleFormationMotion(
        Array.from({ length: count }, (_, i) =>
          cue(`c${String(i).padStart(2, "0")}`, 3 * i, state(i, 0, 1), state(i + 1, 0, 1), layouts[i % 2])),
        "unit",
      );
      const bound: number = Math.log2(count) + 1;
      for (const i of [0, count / 2, count - 1]) {
        const t: number = 3 * i + 1;
        let found: ReturnType<typeof motion.sample> | undefined;
        const midpoints: number = watchMath("floor", (): void => void (found = motion.sample(t))).length;
        assert.ok(midpoints > 0 && midpoints <= bound, `${midpoints} midpoints`);
        assert.equal(found!.motion.translation.x, i + 0.5);
        assert.deepEqual(found!.arrangement, { index: i, progress: 0.5 });
        assert.equal(found!.motion.reform!.layout, layouts[i % 2]);
        // The two asked apart search twice.
        const apart: number = watchMath("floor", (): void => {
          motion(t);
          motion.sample(t);
        }).length;
        assert.ok(apart > bound, `${apart} midpoints`);
      }
    }
  });
});
