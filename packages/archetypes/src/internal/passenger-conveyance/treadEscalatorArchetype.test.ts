import type { IAutoMovieAffordance, IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { treadEscalatorArchetype } from "./treadEscalatorArchetype";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("treadEscalatorArchetype", (): void => {
  // A 1 m step band whose handrail stands 0.9 m above the treads.
  const tread = treadEscalatorArchetype({ dimensions: { width: 1, handrail: 0.9 } });

  test("draws one 0.4 m pitch of a 1 m step, 0.05 m thick, its top at the origin", (): void => {
    const part: IAutoMovieModelPart | undefined = tread.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === "tread",
    );
    assert.ok(part !== undefined, "the tread is built");
    const { geometry, transform } = part;
    assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", "the tread is a box");
    assert.ok(transform !== null, "the tread is placed");
    near(geometry.shape.width, 1);
    near(geometry.shape.height, 0.05);
    near(geometry.shape.depth, 0.4);
    near(transform.translation.y + geometry.shape.height / 2, 0);
    near(transform.translation.x, 0);
    near(transform.translation.z, 0);
  });

  test("offers the tread's top at its origin as a surface one pitch deep", (): void => {
    const surface: IAutoMovieAffordance = tread.affordance("tread");
    assert.equal(surface.kind, "surface");
    assert.deepEqual(surface.frame.translation, { x: 0, y: 0, z: 0 });
    near(surface.width, 1);
    near(surface.depth, 0.4);
  });

  test("holds each handrail's grip 0.1 m outside the step's edge at the handrail's height", (): void => {
    for (const [id, x] of [
      ["leftRail", 0.6],
      ["rightRail", -0.6],
    ] satisfies ["leftRail" | "rightRail", number][]) {
      const rail: IAutoMovieAffordance = tread.affordance(id);
      assert.equal(rail.kind, "handle");
      assert.equal(rail.grip, "power");
      assert.equal(rail.symmetry, "round");
      near(rail.frame.translation.x, x);
      near(rail.frame.translation.y, 0.9);
      near(rail.frame.translation.z, 0);
      near(rail.length, 0.4);
      near(rail.aperture, 0.08);
    }
  });

  test("records the tread's width, depth and 15 kg mass", (): void => {
    assert.deepEqual(tread.dimensions, { width: 1, depth: 0.4, mass: 15 });
    assert.ok(tread.body !== null, "the tread is a body");
    near(tread.body.mass, 15);
  });
});
