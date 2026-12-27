import type {
  IAutoMovieGeometry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieArchetypeDetail } from "../../../models/core/AutoMovieArchetypeDetail";
import { assertArchetypeDetail } from "./assertArchetypeDetail";
import { showsPart } from "./showsPart";

/** Exercise a dynamically supplied option and inspect the selected rigid piece. */
export function assertDetailSelection<Id extends string, D extends string>(
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration<Id, D>,
  target: string,
  states: readonly IAutoMovieModelReader.IState[],
): ReturnType<typeof assertArchetypeDetail> & { high: IAutoMovieModelDeclaration<Id, D> } {
  const original = create({});
  const low = create({ detail: "low" });
  const high = create({ detail: "high" });
  assert.ok(!Object.hasOwn(low.draw.fixed ?? {}, "detail"), "detail leaked into dimensions");
  assert.deepEqual(low, original);
  const { drawings, ...physical } = high;
  assert.deepEqual(physical, original);
  assert.ok(drawings?.length, "high detail needs a drawing");
  const pair = assertArchetypeDetail(low, high, states);
  const { base, detailed } = pair;
  assert.ok(detailed.some(({ name }) => showsPart(low, target, name, pair.dimensions)), target);
  const drawn = [target, ...pair.names];
  // A surface over several cells has no single cell to match end for end.
  const whole = new Set(detailed.filter((part, i) => part.material !== base[i]!.material).map(({ name }) => name));
  for (const [i, part] of detailed.entries()) {
    const source = base[i]!;
    assert.equal(source.id, part.id);
    if (whole.has(part.name)) continue;
    if (!drawn.some((name) => showsPart(low, name, part.name, pair.dimensions))) continue;
    assert.ok(part.geometry.type === "mesh", part.id);
    assert.notDeepEqual(part.geometry, source.geometry, part.id);
    const before = ends(source.geometry);
    const after = ends(part.geometry);
    for (const [side, y] of before.entries())
      assert.ok(Math.abs(y - after[side]!) <= 64 * Number.EPSILON * Math.max(1, Math.abs(y)),
        `${part.id} end ${side}: ${after[side]} vs ${y}`);
  }
  return { ...pair, high };
}

/** Local shaft ends, including the hemispheres of a round strut. */
function ends(geometry: IAutoMovieGeometry): [number, number] {
  if (geometry.type === "mesh") {
    let low: number = Infinity;
    let high: number = -Infinity;
    const { positions } = geometry.mesh;
    for (let i = 1; i < positions.length; i += 3) {
      low = Math.min(low, positions[i]!);
      high = Math.max(high, positions[i]!);
    }
    return [low, high];
  }
  assert.ok(geometry.type === "primitive");
  const { shape } = geometry;
  assert.ok(shape.type !== "plane");
  const half = shape.type === "sphere" ? shape.radius
    : shape.type === "capsule" ? shape.height / 2 + shape.radius : shape.height / 2;
  return [-half, half];
}
