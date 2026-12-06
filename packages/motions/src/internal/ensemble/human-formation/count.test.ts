import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { count } from "./count";

describe("count", () => {
  const frame = { kind: "fixed" as const, at: { x: 0, y: 0, z: 0 }, heading: 0 };

  test("adds the members of every block", () => {
    assert.equal(
      count({
        frame,
        blocks: [
          { layout: { kind: "arc", radius: 2, arcDegrees: 90 }, count: 3 },
          { layout: { kind: "scatter", radius: 4, seed: 1 }, count: 5 },
        ],
      }),
      8,
    );
  });

  test("holds no one without blocks", () => {
    assert.equal(count({ frame, blocks: [] }), 0);
  });
});
