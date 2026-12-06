import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { formatArchetypeRefusal } from "./formatArchetypeRefusal";

const PROPS: AutoMovieArchetypeRefusal.IProps = {
  kind: "parameter",
  archetype: "chair",
  axis: "height",
  value: 2,
  reason: "a 2 m seat is out of reach",
  fix: "lower the seat",
};

test("states the archetype, axis, reason and fix, with the feasible values between when there are any", (): void => {
  assert.equal(
    formatArchetypeRefusal(PROPS, { kind: "range", minimum: 0.38, maximum: 0.48, unit: "m" }),
    "chair height: a 2 m seat is out of reach; feasible: 0.38 to 0.48 m; fix: lower the seat",
  );
  assert.equal(formatArchetypeRefusal(PROPS, null), "chair height: a 2 m seat is out of reach; fix: lower the seat");
});
