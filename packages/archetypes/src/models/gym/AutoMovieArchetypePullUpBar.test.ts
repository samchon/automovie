import { archetypeRange } from "../../internal/test/archetypes/archetypeRange";
import { PULL_UP_BAR_BANDS } from "../../internal/training-apparatus/PULL_UP_BAR_BANDS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypePullUpBar } from "./AutoMovieArchetypePullUpBar";

const { gym, horizontalBar } = GYM_INPUTS.pullUpBar;
/** The gymnastics norm's measures with the tolerance of each, metres. */
const NORM = {
  top: [2.79, 2.81], length: [2.39, 2.41], diameter: [0.0279, 0.0281], guySpan: [5.45, 5.55], guyDepth: [3.95, 4.05],
} as const;
/** An author's own low, thick bar for children, on small plates. */
const low = {
  kind: "gym", height: 1.4, length: 0.9, diameter: 0.04, upright: 0.045, mass: 22, plate: 0.3, plateThickness: 0.006,
} as const;

describe("AutoMovieArchetypePullUpBar", (): void => {
  test("holds a gym's bar of any size level between posts that stand on floor plates", (): void => {
    for (const params of [gym, low]) {
      const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypePullUpBar.create({ ...params }));
      assertNear(site("bar").y, params.height, "height");
      assertNear(affordance("bar").length!, params.length, "length");
      assertNear(affordance("bar").aperture!, params.diameter, "thickness");
      assertNear(archetypeExtent(reader, "x", ["bar"]).size, params.length + 2 * params.upright, "the bar runs to its posts' axes");
      assertNear(model.properties!.mass, params.mass, "mass");
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const plate = archetypeExtent(reader, "y", [`plate-${side}`]);
        assertNear(plate.low, 0, `${side} plate on the floor`);
        assertNear(archetypeExtent(reader, "y", [`upright-${side}`]).low, plate.high, `${side} post on its plate`);
        const post = archetypeExtent(reader, "x", [`upright-${side}`]);
        assertNear(sign > 0 ? post.low : -post.high, params.length / 2, `${side} post at the bar's end`);
      }
    }
    const { reader } = prepareArchetype(AutoMovieArchetypePullUpBar.create({ ...low }));
    assertNear(archetypeExtent(reader, "z", ["plate-left"]).size, low.plate, "the author's plate");
    assertNear(archetypeExtent(reader, "y", ["plate-left"]).size, low.plateThickness, "the author's thickness");
  });

  test("keeps the horizontal bar within the norm's tolerances and moves with each", (): void => {
    for (const end of [0, 1] as const) {
      const top = NORM.top[end];
      const diameter = NORM.diameter[end];
      const length = NORM.length[end];
      const { reader, site } = prepareArchetype(AutoMovieArchetypePullUpBar.create({
        ...horizontalBar, top, diameter, length,
      }, 1));
      assertNear(archetypeExtent(reader, "y", ["bar"]).high, top, "upper edge");
      assertNear(site("bar").y, top - diameter / 2, "axis");
      assertNear(
        archetypeExtent(reader, "x", ["upright-left"]).low - archetypeExtent(reader, "x", ["upright-right"]).high, length, "length",
      );
    }
    const drawn = prepareArchetype(AutoMovieArchetypePullUpBar.create({ ...horizontalBar }, 4)).model.dimensions;
    for (const key of ["top", "length", "diameter", "guySpan", "guyDepth"] as const)
      assert.ok(drawn[key]! >= NORM[key][0] && drawn[key]! <= NORM[key][1], key);
  });

  test("holds each post of the horizontal bar by two cables to the floor", (): void => {
    const { model } = prepareArchetype(AutoMovieArchetypePullUpBar.create({
      ...horizontalBar, guySpan: 5, guyDepth: 3.6, guyDiameter: 0.008,
    }, 1));
    const guys = model.spans.map(({ id }) => id).sort();
    assert.deepEqual(guys, ["guy-left-front", "guy-left-rear", "guy-right-front", "guy-right-rear"]);
    assert.equal(prepareArchetype(AutoMovieArchetypePullUpBar.create({ ...gym })).model.spans.length, 0);
    assert.equal(prepareArchetype(AutoMovieArchetypePullUpBar.create({
      ...gym, guySpan: 2.5, guyDepth: 1.5, guyDiameter: 0.006,
    })).model.spans.length, 4);
  });

  test("lets the middle of a bar with a sag go down as far as its channel says", (): void => {
    for (const params of [horizontalBar, { ...gym, sag: 0.02 }]) {
      const declaration = AutoMovieArchetypePullUpBar.create({ ...params }, 1);
      const { model, site, reader } = prepareArchetype(declaration);
      const sag = model.dimensions.sag!;
      if ("sag" in params) assertNear(sag, params.sag, "the author's sag");
      else assert.ok(sag >= archetypeRange(PULL_UP_BAR_BANDS.horizontalBar.sag!).minimum && sag <= archetypeRange(PULL_UP_BAR_BANDS.horizontalBar.sag!).maximum, `${sag}`);
      assert.deepEqual(declaration.rig!.channels, [
        { id: "barSag", unit: "m", range: { least: 0, most: { dimension: "sag" } }, rest: 0 },
      ]);
      // The bar is level until the channel moves.
      assertNear(archetypeExtent(reader, "y", ["bar"]).high - site("bar").y, model.dimensions.diameter! / 2, "level at rest");
    }
    assert.equal(AutoMovieArchetypePullUpBar.create({ ...gym }).bends, undefined, "a gym's bar of no stated sag");
  });

  test("takes a horizontal bar of an author's own height, by its axis or by its edge", (): void => {
    const byAxis = prepareArchetype(AutoMovieArchetypePullUpBar.create({ ...horizontalBar, height: 2.2 }, 1));
    assertNear(byAxis.site("bar").y, 2.2, "axis");
    const byEdge = prepareArchetype(AutoMovieArchetypePullUpBar.create({
      ...horizontalBar, top: 2.9, diameter: 0.028,
    }, 1));
    assertNear(byEdge.site("bar").y, 2.886, "edge");
  });

  test("reports a post thinner than its bar and guys without all their measures", (): void => {
    assertArchetypeFault(AutoMovieArchetypePullUpBar.create({ ...gym, upright: 0.012 }), /end of bar reaches .* out of upright-/);
    const half = AutoMovieArchetypePullUpBar.create({ ...gym, guySpan: 2.5 });
    assertArchetypeFault(half, /./);
  });
});
