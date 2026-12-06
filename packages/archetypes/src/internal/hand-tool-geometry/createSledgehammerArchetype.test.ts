import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { SLEDGEHAMMER_BANDS } from "./SLEDGEHAMMER_BANDS";
import { createSledgehammerArchetype } from "./createSledgehammerArchetype";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

test("draws the length, the head, its weight and the whole weight inside their bands", (): void => {
  const B = SLEDGEHAMMER_BANDS;
  assert.deepEqual(
    archetypeBandSweep([
      { name: "length", minimum: B.length.minimum, maximum: B.length.maximum, source: B.length.source, measure: (s: number): number => archetypeExtent(createSledgehammerArchetype({}, s), "y").high },
      { name: "head", minimum: B.head.minimum, maximum: B.head.maximum, source: B.head.source, measure: (s: number): number => archetypeExtent(createSledgehammerArchetype({}, s), "z", ["head"]).size },
      { name: "head mass", minimum: B.headMass.minimum, maximum: B.headMass.maximum, source: B.headMass.source, measure: (s: number): number => createSledgehammerArchetype({}, s).masses.head ?? NaN },
      { name: "mass", minimum: B.mass.minimum, maximum: B.mass.maximum, source: B.mass.source, measure: (s: number): number => createSledgehammerArchetype({}, s).body.mass },
    ]),
    [],
  );
});

test("weighs the whole at least the head and a hickory handle of its own volume, refusing a lighter fixed whole", (): void => {
  for (let seed: number = 0; seed < 200; seed++) {
    const hammer = createSledgehammerArchetype({}, seed);
    // Hickory 800 kg/m3 over the 36 mm handle from the head's top to the end.
    const handle: number = 800 * Math.PI * 0.018 ** 2 * (archetypeExtent(hammer, "y").high - 0.08);
    assert.ok((hammer.masses.handle ?? NaN) >= handle - 1e-12, `seed ${seed}: ${hammer.masses.handle} under ${handle}`);
  }
  assert.throws(() => createSledgehammerArchetype({ length: 0.9, headMass: 4.5, mass: 4.6 }), { name: "AutoMovieArchetypeRefusal", axis: "mass" });
  assert.doesNotThrow(() => createSledgehammerArchetype({ length: 0.9, headMass: 4.5, mass: 5.5 }));
});

test("strikes with the head's +Z face and holds the handle two-handed above the head", (): void => {
  const hammer = createSledgehammerArchetype({ length: 0.9, head: 0.2 }, 1);
  const face: IAutoMovieAffordance = hammer.affordance("face");
  near(face.frame.translation, { x: 0, y: 0.04, z: 0.1 });
  near(AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
  assert.equal(face.width, 0.08);
  const shaft: IAutoMovieAffordance = hammer.affordance("shaft");
  near(shaft.frame.translation, { x: 0, y: (0.08 + 0.9) / 2, z: 0 });
  close(shaft.length ?? NaN, 0.82, "shaft");
  assert.equal(shaft.grip, "two-hand");
  assert.equal(hammer.name, "a sledgehammer");
});

test("draws a pickaxe's 56 cm pick head with its point reaching 28 cm forward", (): void => {
  const pick = createSledgehammerArchetype({ kind: "pickaxe" }, 1);
  close(archetypeExtent(pick, "z", ["head"]).size, 0.56, "pick");
  near(pick.affordance("face").frame.translation, { x: 0, y: 0.04, z: 0.28 });
  assert.equal(pick.affordance("face").width, 0.02);
  assert.equal(pick.name, "a pickaxe");
});
