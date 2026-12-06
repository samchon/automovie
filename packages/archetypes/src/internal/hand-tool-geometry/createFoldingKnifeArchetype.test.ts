import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFoldingKnifeArchetype } from "./createFoldingKnifeArchetype";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

// A 3 in blade folding into a handle 2.5 cm longer, pivoting 8 mm from the handle's end.
const BLADE: number = 3 * 0.0254;
const HANDLE: number = BLADE + 0.025;
const PIVOT: number = HANDLE - 0.008;

test("folds the blade wholly inside the handle, back from the pivot", (): void => {
  const knife = createFoldingKnifeArchetype();
  const handle = archetypeExtent(knife, "z", ["handle"]);
  const blade = archetypeExtent(knife, "z", ["blade"]);
  close(handle.low, 0, "handle butt");
  close(handle.high, HANDLE, "handle end");
  close(blade.high, PIVOT, "blade root");
  close(blade.low, PIVOT - BLADE, "blade point");
  assert.ok(blade.low >= handle.low, `${blade.low}`);
  close(knife.body.mass, 0.09, "mass");
});

test("hinges the blade half a turn about +X at the pivot, its point and stud riding it", (): void => {
  const knife = createFoldingKnifeArchetype();
  const hinge: IAutoMovieAffordance = knife.affordance("blade");
  near(hinge.frame.translation, { x: 0, y: 0, z: PIVOT });
  near(AutoMovieEngineQuaternion.rotateVector(hinge.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 });
  assert.equal(hinge.kind, "hinge");
  assert.equal(hinge.travel, 180);
  assert.deepEqual(hinge.parts, ["blade"]);
  near(knife.affordance("point").frame.translation, { x: 0, y: 0, z: PIVOT - BLADE });
  assert.equal(knife.affordance("point").rides, "blade");
  assert.equal(knife.affordance("stud").rides, "blade");
});

test("grips the handle's whole length from its underside", (): void => {
  const grip: IAutoMovieAffordance = createFoldingKnifeArchetype().affordance("grip");
  near(grip.frame.translation, { x: 0, y: -0.011, z: HANDLE / 2 });
  assert.equal(grip.length, HANDLE);
  assert.equal(grip.aperture, 0.022);
});

test("takes the scene id when given and its own name otherwise", (): void => {
  assert.equal(createFoldingKnifeArchetype().id, "foldingKnife");
  assert.equal(createFoldingKnifeArchetype({ id: "pocket/knife" }).id, "pocket/knife");
});
