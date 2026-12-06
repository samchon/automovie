import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { primitiveMassArchetype } from "./primitiveMassArchetype";

test("refuses a dimension that is not positive", (): void => {
  assert.throws(() => primitiveMassArchetype({ type: "box", width: 0, height: 1, depth: 1 }), /box needs positive width/);
  assert.throws(() => primitiveMassArchetype({ type: "sphere", radius: -1 }), /sphere needs positive radius/);
  assert.throws(() => primitiveMassArchetype({ type: "plane", width: 1, depth: 0 }), /plane needs positive depth/);
});

test("refuses a solid whose volume or moments underflow to zero", (): void => {
  // (1e-170)³ and (1e-170)² both fall below the smallest double.
  assert.throws(() => primitiveMassArchetype({ type: "sphere", radius: 1e-170 }), /representable volume and principal moments/);
});

test("passes a positive plane through as massless", (): void => {
  assert.equal(primitiveMassArchetype({ type: "plane", width: 2, depth: 3 }), null);
});
