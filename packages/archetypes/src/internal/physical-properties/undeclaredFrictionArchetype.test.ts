import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { undeclaredFrictionArchetype } from "./undeclaredFrictionArchetype";

test("names the part and offers the parts whose surfaces are declared", (): void => {
  const refusal: AutoMovieArchetypeRefusal = undeclaredFrictionArchetype(
    "cart",
    "the wheel contact",
    "axle",
    { tyre: "rubber", deck: "wood" },
  );
  assert.ok(refusal instanceof AutoMovieArchetypeRefusal);
  assert.equal(refusal.archetype, "cart");
  assert.equal(refusal.axis, "surface");
  assert.equal(refusal.value, "axle");
  assert.deepEqual(refusal.feasible, { kind: "alternatives", values: ["tyre", "deck"] });
  assert.match(refusal.reason, /the wheel contact declares no surface for its part "axle"/);
});
