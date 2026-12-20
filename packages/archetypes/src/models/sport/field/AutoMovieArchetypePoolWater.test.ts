import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { meshArchetypePart } from "../../../executable/cases/internal/meshArchetypePart";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePoolWater } from "./AutoMovieArchetypePoolWater";

/** The sheet's triangles where they stand in the model. */
function placed(built: ReturnType<typeof AutoMovieArchetypePoolWater.create>): IAutoMovieMesh {
  const [part] = requireArchetypeFixture(built).parts;
  assert.ok(part !== undefined, "a sheet");
  return meshArchetypePart(part);
}

describe("AutoMovieArchetypePoolWater", (): void => {
  test("lays a translucent water sheet at local Y zero with its width and length", (): void => {
    const built = AutoMovieArchetypePoolWater.create({ width: 10, length: 25 }, 1);
    assert.ok(built.success, JSON.stringify(built));
    const water = built.value.affordance("water");
    assert.equal(water.kind, "surface");
    assert.equal(water.frame.translation.y, 0);
    assert.equal(water.width, 10);
    assert.equal(water.depth, 25);
    assert.deepEqual(
      built.value.parts.map((part) => part.id),
      ["surface"],
    );
  });

  test("draws both spans from the seed when omitted", (): void => {
    const built = AutoMovieArchetypePoolWater.create({ id: "lane" }, 2);
    assert.ok(built.success, JSON.stringify(built));
    assert.equal(built.value.id, "lane");
    const water = built.value.affordance("water");
    assert.ok(water.width !== undefined && water.width >= 2.5 && water.width <= 25);
    assert.ok(water.depth !== undefined && water.depth >= 5 && water.depth <= 50);
  });

  test("lays the sheet level, the drawn width by the drawn length, centred on the origin", (): void => {
    const { positions } = placed(AutoMovieArchetypePoolWater.create({ width: 10, length: 25 }, 1));
    for (const [axis, low, high] of [
      [0, -5, 5],
      [1, 0, 0],
      [2, -12.5, 12.5],
    ] as const) {
      const values: number[] = positions.filter((_, i: number): boolean => i % 3 === axis);
      const [from, to] = [Math.min(...values), Math.max(...values)];
      assert.ok(Math.abs(from - low) <= 1e-12 && Math.abs(to - high) <= 1e-12, `axis ${axis}: ${from} to ${to}`);
    }
  });

  test("winds every triangle of the sheet to face up", (): void => {
    const { positions, indices } = placed(AutoMovieArchetypePoolWater.create({}, 3));
    assert.ok(indices !== null && indices.length > 0, "an indexed surface");
    const vertex = (index: number): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.create(positions[3 * index]!, positions[3 * index + 1]!, positions[3 * index + 2]!);
    for (let t: number = 0; t < indices.length; t += 3) {
      const [a, b, c] = [vertex(indices[t]!), vertex(indices[t + 1]!), vertex(indices[t + 2]!)];
      const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.subtract(c, a)),
      );
      assert.ok(Math.abs(normal.y - 1) <= 1e-12, `triangle ${t / 3} faces up: ${JSON.stringify(normal)}`);
    }
  });

  test("draws the water translucent so the pool floor shows through", (): void => {
    const material = requireArchetypeFixture(AutoMovieArchetypePoolWater.create({}, 2)).materials[0];
    assert.ok(material !== undefined, "a water material");
    assert.equal(material.alphaMode, "blend");
    assert.ok(material.opacity < 1, "translucent");
  });

  test("refuses a water span outside its band", (): void => {
    for (const change of [{ width: 0 }, { length: 100 }]) {
      const built = AutoMovieArchetypePoolWater.create(change, 1);
      assert.ok(!built.success, JSON.stringify(change));
    }
  });
});
