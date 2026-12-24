import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bindJointNames } from "./bindJointNames";

function nodes(...names: (string | null)[]): { id: string; name: string | null }[] {
  return names.map((name: string | null, index: number): { id: string; name: string | null } => ({ id: `node_${index}`, name }));
}

describe("bindJointNames", (): void => {
  test("binds an excavator's joints and lists the one it lacks", (): void => {
    assert.deepEqual(
      bindJointNames(nodes("chassis", "boom", "stick", "bucket", null), {
        name: "digger",
        entries: ["bucket", "stick", "boom", "cab", "chassis"].map((from: string): { from: string; to: string } => ({ from, to: `${from}_joint` })),
      }),
      {
        pairs: [
          { node: "node_3", joint: "bucket_joint" },
          { node: "node_2", joint: "stick_joint" },
          { node: "node_1", joint: "boom_joint" },
          { node: "node_0", joint: "chassis_joint" },
        ],
        missing: [{ from: "cab", to: "cab_joint" }],
        ambiguous: [],
        repeated: [],
        unmapped: ["node_4"],
      },
    );
  });

  test("binds no shared name and changes no letter", (): void => {
    assert.deepEqual(
      bindJointNames(nodes("leg", "leg", "Hips"), { name: "n", entries: [{ from: "leg", to: "left" }, { from: "hips", to: "hips" }] }),
      {
        pairs: [],
        missing: [{ from: "hips", to: "hips" }],
        ambiguous: [{ from: "leg", to: "left", nodes: ["node_0", "node_1"] }],
        repeated: [],
        unmapped: ["node_2"],
      },
    );
  });

  test("takes the first entry of a naming that contradicts itself and lists the others", (): void => {
    assert.deepEqual(
      bindJointNames(nodes("a", "b"), { name: "n", entries: [{ from: "a", to: "x" }, { from: "a", to: "y" }, { from: "b", to: "x" }] }),
      {
        pairs: [{ node: "node_0", joint: "x" }],
        missing: [],
        ambiguous: [],
        repeated: [{ from: "a", to: "y" }, { from: "b", to: "x" }],
        unmapped: [],
      },
    );
  });
});
