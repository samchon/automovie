import type { IAutoMovieAffordance, IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { archetypeAffordance } from "./archetypeAffordance";

const AT: IAutoMovieTransform = { translation: { x: 0, y: 0.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const SEAT: IAutoMovieAffordance = { id: "seat", kind: "surface", extent: null, frame: AT };
const BACK: IAutoMovieAffordance = { id: "back", kind: "surface", extent: null, frame: AT };

test("finds a declared affordance by id", (): void => {
  assert.equal(archetypeAffordance({ id: "chair-1", name: "chair", affordances: [SEAT, BACK] }, "back", "chair"), BACK);
});

test("refuses an undeclared id, listing the declared ones and naming the model", (): void => {
  assert.throws(() => archetypeAffordance({ id: "chair-1", name: "chair", affordances: [SEAT, BACK] }, "arm", "chair"), {
    name: "AutoMovieArchetypeRefusal",
    kind: "affordance",
    archetype: "chair",
    axis: "affordance",
    value: "arm",
    feasible: { kind: "alternatives", values: ["seat", "back"] },
    reason: 'chair has no affordance "arm"',
  });
  assert.throws(() => archetypeAffordance({ id: "chair-1", name: null, affordances: [] }, "arm", "chair"), {
    feasible: { kind: "alternatives", values: [] },
    reason: 'chair-1 has no affordance "arm"',
  });
});
