import assert from "node:assert/strict";

import type { IModelForm } from "../../model-form/IModelForm";

/** Every oriented edge must have exactly one opposite on the same cell. */
export function assertClosedCells(forms: readonly IModelForm[]): void {
  assert.ok(forms.length > 0);
  for (const { cell } of forms) {
    assert.ok(cell);
    const ids = new Map(cell.hull.vertices.map((point, i) => [point, i] as const));
    const edges = new Set<string>();
    for (const { loop } of cell.hull.faces) {
      assert.ok(loop.length >= 3);
      for (const [i, point] of loop.entries()) {
        const a = ids.get(point);
        const b = ids.get(loop[(i + 1) % loop.length]!);
        assert.ok(a !== undefined && b !== undefined && a !== b);
        const edge = `${a}/${b}`;
        assert.ok(!edges.has(edge));
        edges.add(edge);
      }
    }
    for (const edge of edges) {
      const [a, b] = edge.split("/");
      assert.ok(edges.has(`${b}/${a}`));
    }
    assert.equal(ids.size - edges.size / 2 + cell.hull.faces.length, 2);
  }
}
