import { archetypeBoxCorners } from "../../../../../test/src/support/archetypes/archetypeBoxCorners";
import { assert, test } from "../../../../../test/src/support/unit";
import { appendArchetypeConvexCell } from "./appendArchetypeConvexCell";
import { ArchetypeBuilderParts } from "./ArchetypeBuilderParts";

test("refuses a repeated id across primitives and convex cells", (): void => {
  const box = { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } } as const;
  const corners = archetypeBoxCorners({ x: 1, y: 1, z: 1 });
  const at = { x: 0, y: 0, z: 0 };
  for (const [first, second] of [
    ["cell", "cell"],
    ["box", "cell"],
    ["cell", "box"],
  ] as const) {
    const parts: ArchetypeBuilderParts = new ArchetypeBuilderParts("fixture");
    const lay = (kind: "box" | "cell"): void =>
      kind === "box" ? parts.add("same", box, at, undefined, undefined) : appendArchetypeConvexCell(parts, "same", corners);
    lay(first);
    assert.throws(() => lay(second), /already has a part "same"/, `${first} then ${second}`);
  }
});

test("refuses an opacity outside zero through one by name", (): void => {
  for (const opacity of [-0.5, 1.5]) {
    const parts: ArchetypeBuilderParts = new ArchetypeBuilderParts("fixture");
    assert.throws(
      () =>
        parts.add(
          "panel",
          { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
          { x: 0, y: 0, z: 0 },
          undefined,
          { opacity },
        ),
      /opacity must lie in \[0, 1\]/,
    );
    assert.deepEqual(parts.parts, []);
  }
});
