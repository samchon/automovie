import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRampArchetype } from "../building-access/createRampArchetype";
import type { ArchetypeShapesReader } from "./ArchetypeShapesReader";
import { prepareArchetypeShapeReader } from "./prepareArchetypeShapeReader";

const RAMP = createRampArchetype({ slope: 1 / 12, rise: 0.6, width: 1, mass: 300 });

test("offers no shapes for a visual-only model, even with a reader in hand", (): void => {
  const reader: ArchetypeShapesReader = () => () => [];
  assert.equal(prepareArchetypeShapeReader({ properties: null, parts: RAMP.parts }, reader), undefined);
  assert.equal(prepareArchetypeShapeReader({ properties: null, parts: RAMP.parts }, undefined), undefined);
});

test("keeps a physical model's prepared reader, or prepares one over its parts", (): void => {
  const reader: ArchetypeShapesReader = () => () => [];
  assert.equal(prepareArchetypeShapeReader({ properties: RAMP.properties, parts: RAMP.parts }, reader), reader);
  const prepared = prepareArchetypeShapeReader({ properties: RAMP.properties, parts: RAMP.parts }, undefined);
  assert.ok(prepared);
  // One shape per solid part of the ramp: the incline, its support and the landing.
  assert.deepEqual(
    prepared(RAMP.parts, RAMP.parts)().map(({ id }) => id),
    RAMP.parts.map(({ id }) => id),
  );
});
