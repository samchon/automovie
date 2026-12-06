import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { framed } from "./framed";

const FRAMED: IAutoMovieMotionHumanColliders.IExternal = {
  subject: "table",
  part: "top",
  pose: { position: { x: 0.5, y: 0.8, z: 0.1 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } },
  shapes: [
    {
      id: "s",
      material: "wood",
      kind: "sphere",
      radius: 0.1,
      transform: { position: { x: 0.05, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  ],
};

describe("framed", () => {
  test("reflects the frame and its shapes and keeps every other field", () => {
    const out = framed(FRAMED);
    assert.equal(out.subject, "table");
    assert.equal(out.part, "top");
    assert.deepStrictEqual(out.pose, { position: { x: -0.5, y: 0.8, z: 0.1 }, rotation: { x: 0, y: -0.6, z: -0, w: 0.8 } });
    assert.deepStrictEqual(out.shapes[0]!.transform.position, { x: -0.05, y: 0, z: 0 });
  });

  test("is its own inverse", () => {
    assert.deepStrictEqual(framed(framed(FRAMED)), FRAMED);
  });
});
