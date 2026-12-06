import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveModelSpanState } from "./resolveModelSpanState";

test("refuses a span the archetype does not declare, listing the ones it does", (): void => {
  assert.throws(() => resolveModelSpanState("rope", "climbing rope", [], [], [], "main"), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "rope",
    axis: "span",
    value: "main",
    feasible: { kind: "alternatives", values: [] },
    reason: 'climbing rope has no span "main"',
  });
});
