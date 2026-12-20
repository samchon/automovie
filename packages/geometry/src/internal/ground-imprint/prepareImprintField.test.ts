import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryGroundImprint as Imprint } from "../../space/AutoMovieGeometryGroundImprint";

const material: Imprint.IMaterial = {
  compliance: 0.1, depth: 0.5, spacing: 1, compression: 0.5, repose: 45,
};

function square(x: number, start: number): Imprint.IContact {
  return { start, end: start + 1, load: 8, outline: () => [
    { x: x - 1, y: 0, z: -1 }, { x: x + 1, y: 0, z: -1 },
    { x: x + 1, y: 0, z: 1 }, { x: x - 1, y: 0, z: 1 },
  ] };
}

test("retains half the displaced volume and resolves the shared bank in film order", () => {
  let calls: number = 0;
  const first = square(-1, 1);
  const result = Imprint.field({ level: 3, material, contacts: [
    { ...first, outline: (t) => { ++calls; return first.outline(t); } },
    square(1, 3),
  ] });
  assert.ok(result.success);
  const at = result.value.at;
  // 2 Pa lowers one sample by 0.2 m. The four outside columns share 0.1 m.
  assert.ok(nclose(at(6)(0, 0).height, 3.05, 1e-12));
  assert.ok(nclose(at(1)(0, 0).height, 3.025, 1e-12));
  assert.ok(nclose(at(0)(-1, 0).height, 3, 1e-12));
  assert.ok(nclose(at(2)(-1, 0).height, 2.8, 1e-12));
  const point = at(2)(-0.5, 0);
  assert.ok(nclose(point.height, 2.9125, 1e-12));
  assert.ok(nclose(point.normal.x / point.normal.y, -0.225, 1e-12));
  assert.ok(nclose(at(3)(0, 0).height, 3.05, 1e-12));
  assert.equal(calls, 1);
});

test("settles an oversteep print while conserving net column displacement", () => {
  const result = Imprint.field({ level: 0, material: { ...material, repose: 5 }, contacts: [square(0, 0)] });
  assert.ok(result.success);
  const read = result.value.at(0);
  let total: number = 0;
  for (let i: number = -4; i <= 4; ++i) for (let j: number = -4; j <= 4; ++j) {
    const { height, normal } = read(i, j);
    total += height;
    assert.ok(normal.y >= Math.cos(5 * Math.PI / 180));
  }
  assert.ok(nclose(total, -0.1, 1e-12));
  assert.ok(read(0, 0).height > -0.2 && read(0, 0).height < 0);
});

test("rejects overlapping loaded interiors and out-of-domain material", () => {
  const result = Imprint.field({ level: 0, material, contacts: [square(0, 1), square(1, 3)] });
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.path, "$input.contacts[1].outline");
  const invalid = Imprint.field({ level: 0,
    material: { ...material, compression: NaN, repose: Infinity }, contacts: [] });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error) => error.path), ["$input.material.compression", "$input.material.repose"]);
});
