import { vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTable as Table } from "../../furniture/AutoMovieArchetypeTable";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSnapshot } from "./ITableSnapshot";
import type { ITableSolid } from "./ITableSolid";
import type { ITableTopFace } from "./ITableTopFace";
import { TABLE_STOCK_TOP } from "./TABLE_STOCK_TOP";
import { drawTableArchetype } from "./drawTableArchetype";
import { readTableOutput } from "./readTableOutput";
import { selectTableTopFace } from "./selectTableTopFace";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("reflected sites exchange side edges and reverse their traversal", (): void => {
  const model: Table.IOutputs["model"] = requireArchetypeFixture(Table.create({ kind: "counter" }, 42));
  function mirror(point: IAutoMovieVector3): IAutoMovieVector3 {
    return { ...point, x: -point.x };
  }
  for (const u of [0, 0.25, 1]) {
    assert.ok(vclose(mirror(model.site("left", u).translation), model.site("right", 1 - u).translation, 1e-12));
    assert.ok(vclose(mirror(model.site("top", u, 0.3).translation), model.site("top", 1 - u, 0.3).translation, 1e-12));
  }
  const corners: IAutoMovieVector3[] = model.affordance("stack").extent!;
  for (const [i, j] of [[0, 1], [1, 0], [2, 3], [3, 2]] as const)
    assert.deepEqual(mirror(corners[i]!), corners[j]!);
});

test("each ledge spans one exposed top edge with its outward normal", (): void => {
  for (const kind of ["dining", "altar", "counter", "pupilDesk"] as const) {
    const model: Table.IOutputs["model"] = requireArchetypeFixture(Table.create({ kind }, 42));
    const box: ReturnType<typeof model.shapes>[number] | undefined = model.shapes().find(({ id }) => id === "top");
    assert.ok(box?.kind === "box");
    const at: IAutoMovieVector3 = box.transform.position;
    const half: IAutoMovieVector3 = box.halfExtents;
    const y: number = at.y + half.y;
    const corners: IAutoMovieVector3[] = [
      { x: at.x - half.x, y, z: at.z - half.z },
      { x: at.x + half.x, y, z: at.z - half.z },
      { x: at.x + half.x, y, z: at.z + half.z },
      { x: at.x - half.x, y, z: at.z + half.z },
    ];
    const view: Table.IView = Table.prepare().edit({ kind }, 42);
    for (const [id, a, b, x, z] of [
      ["front", 3, 2, 0, 1], ["back", 1, 0, 0, -1],
      ["left", 2, 1, 1, 0], ["right", 0, 3, -1, 0],
    ] as const) {
      const first: IAutoMovieVector3 = model.site(id, 0).translation;
      const last: IAutoMovieVector3 = model.site(id, 1).translation;
      const centre: Table.IOutputs["site"] = requireArchetypeFixture(view.read({ type: "site", id }));
      assert.ok(vclose(first, corners[a]!, 1e-12));
      assert.ok(vclose(last, corners[b]!, 1e-12));
      assert.ok(vclose(AutoMovieArchetypeFrame.point(centre, { x: 0, y: 0, z: 1 }), {
        x: at.x + x * (half.x + 1), y, z: at.z + z * (half.z + 1),
      }, 1e-12));
      // Two independent triangulations of the measured surface. The second
      // reverses traversal and swaps the diagonal. Each exposed edge occurs once.
      for (const triangles of [[[0, 1, 2], [0, 2, 3]], [[3, 2, 1], [3, 1, 0]]]) {
        let matches: number = 0;
        for (const triangle of triangles)
          for (let i: number = 0; i < 3; ++i) {
            const p: IAutoMovieVector3 = corners[triangle[i]!]!;
            const q: IAutoMovieVector3 = corners[triangle[(i + 1) % 3]!]!;
            if ((vclose(p, first, 1e-12) && vclose(q, last, 1e-12)) ||
                (vclose(q, first, 1e-12) && vclose(p, last, 1e-12))) ++matches;
          }
        assert.equal(matches, 1);
      }
    }
  }
});

test("unresolved upper faces report the producer, conflicting part and selector in order", (): void => {
  const table: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind: "altar" }, 42));
  const base: ITableSolid = { type: "base", part: "base", overhang: 0.1 };
  const wrong: ITableSolid = { ...base, part: "top" };
  for (const [solids, reasons] of [
    [[base], [/missing top.upper/]],
    [[wrong], [/requires a slab/]],
    [[TABLE_STOCK_TOP, base, base, TABLE_STOCK_TOP], [/duplicate part base/, /duplicate part top/, /ambiguous/]],
  ] as const) {
    const result: ReturnType<typeof selectTableTopFace> = selectTableTopFace(table, solids);
    assert.ok(!result.success);
    assert.equal(result.errors.length, reasons.length);
    for (const [i, error] of result.errors.entries()) {
      assert.equal(error.archetype, "table");
      assert.equal(error.axis, "top.upper");
      assert.match(error.reason, reasons[i]!);
    }
  }
});

test("selecting a reordered upper face leaves every support operand unread until mass", (): void => {
  const table: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind: "counter" }, 42));
  let supports: number = 0;
  const top: ITableTopFace = requireArchetypeFixture(selectTableTopFace(table, [
    { type: "base", part: "base", get overhang(): number { ++supports; return 0.1; } },
    TABLE_STOCK_TOP,
  ]));
  const snapshot: ITableSnapshot = { table, top };
  for (const id of ["top", "front", "stack"] as const)
    assert.ok(readTableOutput(snapshot, {}, { type: "site", id }).success);
  assert.equal(supports, 0);
  assert.ok(readTableOutput(snapshot, {}, { type: "centerOfMass" }).success);
  assert.equal(supports, 1);
  assert.ok(readTableOutput(snapshot, {}, { type: "properties" }).success);
  assert.equal(supports, 1);
});
