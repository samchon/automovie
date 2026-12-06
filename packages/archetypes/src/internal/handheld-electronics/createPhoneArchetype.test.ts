import type { IAutoMovieVector3 } from "@automovie/interface";

import { assertArchetypeSurface } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurface";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPhoneArchetype } from "./createPhoneArchetype";

describe("createPhoneArchetype", (): void => {
  test("lays its upright screen on the slab's outer face", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(createPhoneArchetype({}, seed), "screen", "upright");
  });

  test("centres glass over 94% of the case's front face at both size ends", (): void => {
    for (const [width, height, thickness] of [
      [0.0642, 0.1315, 0.00564],
      [0.078, 0.1634, 0.00875],
    ] satisfies [number, number, number][]) {
      const phone = createPhoneArchetype({ width, height, thickness });
      const body = phone.shapes().find((shape): boolean => shape.id === "body");
      assert.ok(body?.kind === "box", "the phone has a box case");
      near(body.halfExtents, { x: width / 2, y: height / 2, z: thickness / 2 });
      const screen = phone.affordance("screen");
      near(screen.frame.translation, { ...body.transform.position, z: body.transform.position.z + thickness / 2 });
      assert.ok(nclose(screen.width ?? 0, 0.94 * width, 1e-9));
      assert.ok(nclose(screen.depth ?? 0, 0.94 * height, 1e-9));
    }
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, 1e-9),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
