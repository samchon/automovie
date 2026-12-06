import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createLampPostArchetype } from "./createLampPostArchetype";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;
const INCH: number = AutoMovieArchetypeUnits.INCH;
const FOOT: number = AutoMovieArchetypeUnits.FOOT;

test("stands Wave's 12 ft shaft on its 9 1/4 in base under Sternberg's 21 by 40 in luminaire", (): void => {
  const lamp = createLampPostArchetype({}, 3);
  near(archetypeExtent(lamp, "y", ["shaft"]).high, 12 * FOOT);
  near(archetypeExtent(lamp, "x", ["luminaire"]).size, 21 * INCH);
  near(archetypeExtent(lamp, "y", ["luminaire"]).size, 40 * INCH);
  near(archetypeExtent(lamp, "x", ["base"]).size, (9 + 1 / 4) * INCH);
});

test("runs its post bar from the base's top to the shaft's top", (): void => {
  const lamp = createLampPostArchetype({}, 3);
  near(lamp.affordance("post").length!, 12 * FOOT - archetypeExtent(lamp, "y", ["base"]).high);
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}
