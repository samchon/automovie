import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { create } from "./create";

const spacing = { lateral: 1, depth: 1 };
const frame = { kind: "fixed" as const, at: { x: 0, y: 0, z: 0 }, heading: 0 };

const refusedOn = (axis: string) => (error: unknown): boolean =>
  error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === axis;

describe("create", () => {
  test("returns the same formation when every block can place its members", () => {
    const formation: IAutoMovieMotionHumanFormation = {
      frame,
      blocks: [{ layout: { kind: "line", ranks: 2, files: 2, spacing }, count: 4 }],
    };
    assert.equal(create(formation), formation);
  });

  test("refuses a formation without a block", () => {
    assert.throws(() => create({ frame, blocks: [] }), refusedOn("blocks"));
  });

  test("refuses the first block holding none or more than its layout seats, naming it", () => {
    for (const count of [0, 5])
      assert.throws(
        () =>
          create({
            frame,
            blocks: [
              { layout: { kind: "arc", radius: 2, arcDegrees: 90 }, count: 2 },
              { layout: { kind: "line", ranks: 2, files: 2, spacing }, count },
            ],
          }),
        refusedOn("blocks[1].count"),
      );
  });
});
