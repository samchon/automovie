import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createStageCasingArchetype } from "./createStageCasingArchetype";

const CASING = createStageCasingArchetype();

function rod(id: string): { radius: number; from: number; to: number } {
  const part = CASING.parts.find((candidate): boolean => candidate.id === id);
  if (part?.geometry.type !== "primitive" || part.geometry.shape.type !== "cylinder" || part.transform === null) assert.fail(id);
  const half: number = part.geometry.shape.height / 2;
  return { radius: part.geometry.shape.radius, from: part.transform.translation.y - half, to: part.transform.translation.y + half };
}

test("stacks rim, body and neck to the .30-06 case's 63.3 mm at its read diameters", (): void => {
  const rim = rod("rim");
  const body = rod("body");
  const neck = rod("neck");
  assert.ok(Math.abs(rim.from) <= 1e-18);
  assert.ok(Math.abs(rim.to - body.from) <= 1e-17);
  assert.ok(Math.abs(body.to - neck.from) <= 1e-17);
  assert.ok(Math.abs(neck.to - 0.0633) <= 1e-17);
  assert.ok(Math.abs(rim.radius - 0.01204 / 2) <= 1e-18);
  assert.ok(Math.abs(body.radius - 0.01196 / 2) <= 1e-18);
  assert.ok(Math.abs(neck.radius - 0.00865 / 2) <= 1e-18);
});

test("pinches the body between the rim and the neck and opens the mouth at the top", (): void => {
  const body = rod("body");
  const grip = CASING.affordance("grip");
  assert.ok(Math.abs((grip.length ?? Number.NaN) - (body.to - body.from)) <= 1e-17);
  assert.ok(Math.abs(grip.frame.translation.y - body.to / 2) <= 1e-17);
  assert.deepEqual(CASING.affordance("mouth").frame.translation, { x: 0, y: 0.0633, z: 0 });
  assert.equal(CASING.properties.mass, 0.013);
});
