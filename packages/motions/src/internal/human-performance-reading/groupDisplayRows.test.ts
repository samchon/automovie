import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { groupDisplayRows } from "./groupDisplayRows";

test("retains first-request group order and exact slots for repeated names", () => {
  const names = ["wardrobe", "actor", "wardrobe", "actor", "camera"] as const;
  const visited: string[] = [];
  const groups = groupDisplayRows(names, (name) => {
    visited.push(name);
    return name;
  });
  assert.deepEqual(visited, names);
  assert.deepEqual(groups, [
    { rows: ["wardrobe", "wardrobe"], positions: [0, 2] },
    { rows: ["actor", "actor"], positions: [1, 3] },
    { rows: ["camera"], positions: [4] },
  ]);
  groups[0]!.rows.shift();
  assert.equal(names[0], "wardrobe");
  assert.deepEqual(groupDisplayRows([], () => "never"), []);
});
