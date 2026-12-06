import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { closedCofferScenicContainerConstruction } from "./closedCofferScenicContainerConstruction";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

function figure(dimensions: Readonly<Partial<Record<string, number>>>, name: string): number {
  const value: number | undefined = dimensions[name];
  assert(value !== undefined, name);
  return value;
}

test("builds the plank coffer closed at its drawn size and weight", (): void => {
  for (const seed of [0, 1, 2]) {
    const coffer = closedCofferScenicContainerConstruction({ id: "hold/coffer" }, seed);
    close(archetypeExtent(coffer, "x").size, figure(coffer.dimensions, "width"), `width ${seed}`);
    close(archetypeExtent(coffer, "z").size, figure(coffer.dimensions, "depth"), `depth ${seed}`);
    close(archetypeExtent(coffer, "y").high, figure(coffer.dimensions, "height"), `height ${seed}`);
    close(coffer.body.mass, figure(coffer.dimensions, "mass"), `mass ${seed}`);
    assert.deepEqual(coffer.affordances.map((affordance) => affordance.id), ["top"]);
    assert.equal(coffer.name, "plank coffer");
    assert.equal(coffer.id, "hold/coffer");
  }
});
