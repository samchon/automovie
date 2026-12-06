import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createToiletArchetype } from "./createToiletArchetype";

// A millimetre, the tolerance of #3368 for a part following its articulation.
const MM: number = 1e-3;

test("stands the lid open at rest and lays it on the seat ring at its full travel", (): void => {
  const toilet = createToiletArchetype({}, 6);
  const seat: number = toilet.dimensions.seat ?? NaN;
  assert.ok(archetypeExtent(toilet, "y", ["lid"]).high > seat + 0.3);
  const closed = toilet.articulate({ lid: toilet.affordance("lid").travel ?? NaN });
  near(archetypeExtent(closed, "y", ["lid"]).low, seat);
  near(archetypeExtent(closed, "z", ["lid"]).high, toilet.dimensions.length ?? NaN);
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}
