import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scenicPodScenicContainerConstruction } from "./scenicPodScenicContainerConstruction";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

function figure(dimensions: Readonly<Partial<Record<string, number>>>, name: string): number {
  const value: number | undefined = dimensions[name];
  assert(value !== undefined, name);
  return value;
}

test("builds the cargo pod at its drawn size and weight with only its top to stack on", (): void => {
  for (const seed of [0, 1, 2]) {
    const pod = scenicPodScenicContainerConstruction({ id: "deck/pod" }, seed);
    close(archetypeExtent(pod, "x").size, figure(pod.dimensions, "width"), `width ${seed}`);
    close(archetypeExtent(pod, "z").size, figure(pod.dimensions, "depth"), `depth ${seed}`);
    close(archetypeExtent(pod, "y").high, figure(pod.dimensions, "height"), `height ${seed}`);
    close(pod.body.mass, figure(pod.dimensions, "mass"), `mass ${seed}`);
    assert.deepEqual(pod.affordances.map((affordance) => affordance.id), ["top"]);
    assert.equal(pod.name, "cargo pod");
    assert.equal(pod.id, "deck/pod");
  }
});
