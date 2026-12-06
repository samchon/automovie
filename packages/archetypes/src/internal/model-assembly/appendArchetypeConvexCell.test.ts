import { archetypeBoxCorners } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBoxCorners";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendArchetypeConvexCell } from "./appendArchetypeConvexCell";
import { createArchetypeBuilderParts } from "./createArchetypeBuilderParts";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";

test("lays an admitted cell again without copying its geometry", (): void => {
  const parts: IArchetypeBuilderParts = createArchetypeBuilderParts("fixture");
  appendArchetypeConvexCell(parts, "first", archetypeBoxCorners({ x: 1, y: 1, z: 1 }));
  const cell = parts.cells.get("first")!;
  appendArchetypeConvexCell(parts, "second", cell, { x: 2, y: 0, z: 0 });
  assert.equal(parts.cells.get("second"), cell);
  assert.equal(parts.parts[1]!.geometry, cell.geometry);
  assert.deepEqual(parts.parts[1]!.transform!.translation, { x: 2, y: 0, z: 0 });
});
