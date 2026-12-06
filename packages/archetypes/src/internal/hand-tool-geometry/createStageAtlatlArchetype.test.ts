import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createStageAtlatlArchetype } from "./createStageAtlatlArchetype";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

function figure(dimensions: Readonly<Partial<Record<string, number>>>, name: string): number {
  const value: number | undefined = dimensions[name];
  assert(value !== undefined, name);
  return value;
}

test("builds the drawn atlatl at its drawn length and weight under its scene id", (): void => {
  for (const seed of [0, 1, 2]) {
    const atlatl = createStageAtlatlArchetype({ id: "camp/atlatl" }, seed);
    close(archetypeExtent(atlatl, "y").size, figure(atlatl.dimensions, "length"), `length ${seed}`);
    close(atlatl.body.mass, figure(atlatl.dimensions, "mass"), `mass ${seed}`);
    assert.equal(atlatl.id, "camp/atlatl");
    assert.equal(atlatl.name, "atlatl");
  }
});
