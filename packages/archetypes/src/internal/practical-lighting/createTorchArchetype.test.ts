import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createTorchArchetype } from "./createTorchArchetype";

describe("createTorchArchetype", (): void => {
  test("stands a 2-cell D torch on its tail: a 214 mm barrel under a 40 mm head 57 mm across", (): void => {
    // Maglite 2-cell D: 254 mm long, 39.67 mm barrel, 674 g.
    const torch = createTorchArchetype({ model: "twoCellD" });
    cylinder(torch.parts, "barrel", 0.03967 / 2, 0.214, { x: 0, y: 0.107, z: 0 });
    cylinder(torch.parts, "head", 0.0285, 0.04, { x: 0, y: 0.234, z: 0 });
    assert.equal(torch.properties.mass, 0.674);
  });

  test("grips the barrel at its middle, shines from the head's face and presses the switch 2 cm under the head", (): void => {
    const torch = createTorchArchetype({ model: "threeCellD" });
    // 313 mm long, so the barrel is 273 mm.
    const grip = torch.affordance("grip");
    near(grip.frame.translation, { x: 0, y: 0.1365, z: 0 });
    assert.ok(Math.abs((grip.length ?? NaN) - 0.273) <= 1e-12);
    assert.equal(grip.aperture, 0.03967);
    near(torch.affordance("lens").frame.translation, { x: 0, y: 0.313, z: 0 });
    const button = torch.affordance("switch");
    near(button.frame.translation, { x: 0, y: 0.253, z: 0.03967 / 2 });
    assert.equal(button.travel, 0.002);
  });
});

function cylinder(parts: readonly IAutoMovieModelPart[], id: string, radius: number, height: number, centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate): boolean => candidate.id === id);
  assert.ok(part && part.geometry.type === "primitive" && part.geometry.shape.type === "cylinder", id);
  assert.ok(Math.abs(part.geometry.shape.radius - radius) <= 1e-12, id);
  assert.ok(Math.abs(part.geometry.shape.height - height) <= 1e-12, id);
  near(part.transform?.translation, centre);
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
