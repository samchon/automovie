import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";
import assert from "node:assert/strict";

/** Carry the entire skin 12 mm along X. Every layer must keep its fit in the new frame. */
export function assertGarmentTranslation(
  fit: IAutoMovieGarmentStretchFit,
  skin: ArrayLike<number>,
  neutral: IAutoMovieGarmentStretchFit.IReport,
): Float32Array[] {
  const moved = Float64Array.from(skin, (v, i) => i % 3 === 0 ? v + 0.012 : v);
  const rest = fit.layers.map(({ name, positions }) => ({ name, positions: positions.slice() }));
  const regions = neutral.regions.map(({ name, required }) => ({ name, required }));
  assert.ok(neutral.contacts);
  const contacts = neutral.contacts.map(({ inner, outer, gap }) => ({ inner, outer, gap }));
  const draws = rest.map(({ positions }) => new Float32Array(positions.length));
  const report = fit.update(moved, draws, true);
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(report.findings ?? [], []);
  assert.deepEqual(report.warnings ?? [], []);
  for (const [layer, { positions, name }] of rest.entries()) {
    const draw = draws[layer]!;
    assert.ok(draw.length > 0, name);
    for (let i = 0; i < draw.length; ++i) {
      const delta = draw[i]! - positions[i]!;
      assert.ok(Math.abs(delta - (i % 3 === 0 ? 0.012 : 0)) < 1e-6, `${name} coordinate ${i} moved ${delta} m`);
    }
  }
  assert.deepEqual(report.regions.map((r) => r.name), regions.map((r) => r.name));
  for (const [i, area] of report.regions.entries()) {
    assert.ok(area.success, JSON.stringify(area));
    assert.equal(area.reason, null);
    assert.ok(area.required > 0 && Math.abs(area.required - regions[i]!.required) < 1e-6);
    assert.equal(area.uncovered, 0);
    assert.equal(area.unresolved, 0);
    assert.equal(area.bare, undefined);
  }
  assert.ok(report.contacts);
  assert.equal(report.contacts.length, contacts.length);
  for (const { inner, outer, gap } of contacts) {
    const next: IAutoMovieGarmentStretchFit.IContact | undefined = report.contacts.find((c) => c.inner === inner && c.outer === outer);
    assert.ok(next, `${inner ?? "skin"} to ${outer}`);
    assert.ok(next.gap >= 0 && Math.abs(next.gap - gap) < 1e-6, JSON.stringify(next));
  }
  return draws;
}
