import type {
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFraming } from "../index";

describe("AutoMovieEngineFraming", (): void => {
  test("nodeSubjectBox places a node's rest extent in the world", (): void => {
    function place(
      x: number,
      y: number,
      z: number,
      turned: boolean,
    ): IAutoMovieTransform {
      return {
        translation: { x, y, z },
        rotation: turned
          ? { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
          : { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
    }
    function close(
      actual: IAutoMovieSubjectBox,
      expected: IAutoMovieSubjectBox,
    ): boolean {
      return (
        vclose(actual.min, expected.min, 1e-12) &&
        vclose(actual.max, expected.max, 1e-12)
      );
    }
    assert.equal(
      close(
        AutoMovieEngineFraming.nodeSubjectBox(place(2, 0.5, -3, false), {
          min: { x: 0, y: 0, z: 0 },
          max: { x: 0, y: 1.8, z: 0 },
        }),
        { min: { x: 2, y: 0.5, z: -3 }, max: { x: 2, y: 2.3, z: -3 } },
      ),
      true,
      "a heights-only extent is a segment at the node",
    );
    assert.equal(
      close(
        AutoMovieEngineFraming.nodeSubjectBox(place(10, 0, 0, true), {
          min: { x: 0, y: 0, z: -1 },
          max: { x: 2, y: 1, z: 1 },
        }),
        { min: { x: 9, y: 0, z: -2 }, max: { x: 11, y: 1, z: 0 } },
      ),
      true,
      "a turned box is bounded by its placed corners",
    );
  });

  test("unionSubjectBoxes is the per-axis extreme of the corners of a list of boxes", (): void => {
    assert.deepEqual(AutoMovieEngineFraming.unionSubjectBoxes([]), null, "empty");
    const only: IAutoMovieSubjectBox = {
      min: { x: -1, y: 0, z: 2 },
      max: { x: 1, y: 3, z: 4 },
    };
    const single: IAutoMovieSubjectBox | null = AutoMovieEngineFraming.unionSubjectBoxes(
      [only],
    );
    assert.deepEqual(single, only, "single corners");
    assert.equal(single !== only, true, "single is new");
    const mixed: IAutoMovieSubjectBox | null = AutoMovieEngineFraming.unionSubjectBoxes(
      [
        only,
        { min: { x: -5, y: 1, z: 3 }, max: { x: 0, y: 2, z: 3 } },
        { min: { x: 0, y: -2, z: 2 }, max: { x: 0, y: 9, z: 7 } },
      ],
    );
    assert.deepEqual(
      mixed,
      {
      min: { x: -5, y: -2, z: 2 },
      max: { x: 1, y: 9, z: 7 },
    },
      "mixed",
    );
    assert.deepEqual(only.min, { x: -1, y: 0, z: 2 }, "first unchanged");
    const many: IAutoMovieSubjectBox[] = Array.from(
      { length: 300_000 },
      (_: unknown, index: number): IAutoMovieSubjectBox => ({
        min: { x: index, y: 0, z: 0 },
        max: { x: index + 1, y: 1, z: 1 },
      }),
    );
    assert.deepEqual(
      AutoMovieEngineFraming.unionSubjectBoxes(many),
      {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 300_000, y: 1, z: 1 },
    },
      "many",
    );
  });
});
