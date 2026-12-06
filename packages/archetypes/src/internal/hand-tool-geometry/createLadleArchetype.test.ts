import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assertArchetypeSurfaces } from "../../../../../tooling/test-runner/src/support/archetypes/assertArchetypeSurfaces";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createLadleArchetype } from "./createLadleArchetype";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

// The read ladle: 32 cm long with a 9 cm bowl.
const LENGTH: number = 0.32;
const BOWL: number = 0.09;

test("puts the bowl beyond the handle, its far side at the read length", (): void => {
  const ladle = createLadleArchetype({}, 1);
  const bowl = archetypeExtent(ladle, "y", ["bowl"]);
  close(bowl.high, LENGTH, "far side");
  close(bowl.low, LENGTH - BOWL, "near side");
  close(archetypeExtent(ladle, "z", ["bowl"]).size, BOWL, "bowl diameter");
  close(archetypeExtent(ladle, "y", ["handle"]).high, LENGTH - BOWL, "handle");
  close(ladle.body.mass, 0.218, "mass");
});

test("opens the bowl toward +Z at its rim", (): void => {
  const face: IAutoMovieAffordance = createLadleArchetype({}, 1).affordance("face");
  near(face.frame.translation, { x: 0, y: LENGTH - BOWL / 2, z: BOWL / 2 });
  near(AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
  assert.equal(face.direction, "normal");
});

test("makes the ladle of steel resting at steel's pair on concrete", (): void => {
  // Steel on concrete: 0.52 static, 0.46 kinetic.
  assertArchetypeSurfaces(createLadleArchetype({}, 1), { handle: "steel", bowl: "steel" }, [0.52, 0.46]);
});
