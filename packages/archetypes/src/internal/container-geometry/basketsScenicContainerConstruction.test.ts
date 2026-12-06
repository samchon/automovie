import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { basketsScenicContainerConstruction } from "./basketsScenicContainerConstruction";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

function figure(dimensions: Readonly<Partial<Record<string, number>>>, name: string): number {
  const value: number | undefined = dimensions[name];
  assert(value !== undefined, name);
  return value;
}

test("builds each basket at its drawn size and weight", (): void => {
  for (const kind of ["coilBasket", "woodenFishBasket"] satisfies ("coilBasket" | "woodenFishBasket")[])
    for (const seed of [0, 1, 2]) {
      const basket = basketsScenicContainerConstruction(kind, {}, seed);
      close(archetypeExtent(basket, "x").size, figure(basket.dimensions, "width"), `${kind} width ${seed}`);
      close(archetypeExtent(basket, "z").size, figure(basket.dimensions, "depth"), `${kind} depth ${seed}`);
      close(archetypeExtent(basket, "y").high, figure(basket.dimensions, "height"), `${kind} height ${seed}`);
      close(basket.body.mass, figure(basket.dimensions, "mass"), `${kind} mass ${seed}`);
    }
});

test("lids the coil basket to stack on and opens the fish basket to fill", (): void => {
  const coil = basketsScenicContainerConstruction("coilBasket", {}, 1);
  const fish = basketsScenicContainerConstruction("woodenFishBasket", {}, 1);
  assert.deepEqual(coil.affordances.map((affordance) => affordance.id), ["top"]);
  assert.deepEqual(fish.affordances.map((affordance) => affordance.id), ["inside"]);
  assert.equal(coil.name, "coil basket");
  assert.equal(fish.name, "wooden fish basket");
});
