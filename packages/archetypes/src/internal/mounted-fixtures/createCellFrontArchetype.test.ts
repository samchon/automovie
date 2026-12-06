import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeCellFront } from "../../architecture/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createCellFrontArchetype } from "./createCellFrontArchetype";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;
const INCH: number = AutoMovieArchetypeUnits.INCH;
const FOOT: number = AutoMovieArchetypeUnits.FOOT;

test("centres as many 7/8 in bars at 4 in centres as fit the cell's width", (): void => {
  // The first bar's section, then one 4 in centre per further bar: 7 across Illinois 720.160's 2 ft 4 in door, 24 across 8 ft.
  for (const [width, count] of [
    [28 * INCH, 7],
    [8 * FOOT, 24],
  ] satisfies [number, number][]) {
    assert.equal(Math.floor((width - (7 / 8) * INCH) / (4 * INCH)) + 1, count);
    const front = createCellFrontArchetype({ width }, 3);
    assert.equal(front.affordances.length, count);
    near(front.affordance("bar1").frame.translation.x + front.affordance(`bar${count}`).frame.translation.x, 0);
  }
});

test("stands the reference grille's bars 8 ft tall at 4 in centres", (): void => {
  const front = createCellFrontArchetype(AutoMovieArchetypeCellFront.REFERENCE, 3);
  near(archetypeExtent(front, "y").high, 8 * FOOT);
  near(archetypeExtent(front, "x", ["bar-1"]).size, (7 / 8) * INCH);
  near(front.affordance("bar2").frame.translation.x - front.affordance("bar1").frame.translation.x, 4 * INCH);
  near(front.affordance("bar7").length ?? NaN, 8 * FOOT);
});

test("refuses a width too narrow for two bars on width", (): void => {
  assert.throws(() => createCellFrontArchetype({ width: 4 * INCH }), { name: "AutoMovieArchetypeRefusal", axis: "width" });
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}
