import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openCrateScenicContainerConstruction } from "./openCrateScenicContainerConstruction";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

function figure(dimensions: Readonly<Partial<Record<string, number>>>, name: string): number {
  const value: number | undefined = dimensions[name];
  assert(value !== undefined, name);
  return value;
}

test("builds the molded crate open at its drawn size and weight", (): void => {
  for (const seed of [0, 1, 2]) {
    const crate = openCrateScenicContainerConstruction({ id: "dock/crate" }, seed);
    close(archetypeExtent(crate, "x").size, figure(crate.dimensions, "width"), `width ${seed}`);
    close(archetypeExtent(crate, "z").size, figure(crate.dimensions, "depth"), `depth ${seed}`);
    close(archetypeExtent(crate, "y").high, figure(crate.dimensions, "height"), `height ${seed}`);
    close(crate.body.mass, figure(crate.dimensions, "mass"), `mass ${seed}`);
    assert.deepEqual(crate.affordances.map((affordance) => affordance.id), ["inside"]);
    assert.equal(crate.name, "molded crate");
    assert.equal(crate.id, "dock/crate");
  }
});
