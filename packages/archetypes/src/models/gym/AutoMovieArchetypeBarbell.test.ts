import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

/** The IWF's bars: the men's 2.2 m and 20 kg, the women's 2.01 m and 15 kg. */
const BARS = [
  ["mens", 2.2, 20],
  ["womens", 2.01, 15],
] satisfies [AutoMovieArchetypeBarbell.Kind, number, number][];

/** The rules' 1.31 m between the inner collars, each 30 mm wide. */
const BETWEEN = 1.31;
const COLLAR = 0.03;

function bar(kind: AutoMovieArchetypeBarbell.Kind, load: number) {
  const declaration = AutoMovieArchetypeBarbell.create({
    ...GYM_INPUTS.barbell, kind, load,
    ...(load === 0 ? {} : { disc: 0.45, stack: load === 100 ? 0.27 : 0.065 }),
  }, 3);
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  return { model: publication.model, reader };
}

describe("AutoMovieArchetypeBarbell", (): void => {
  test("builds each IWF bar at its length and weighs it with both loads together", (): void => {
    for (const [kind, length, bareMass] of BARS) {
      assert.ok(Math.abs(archetypeExtent(bar(kind, 0).reader, "x").size - length) <= 1e-9, `${kind} length`);
      for (const load of [0, 12.5]) {
        const barbell = bar(kind, load).model;
        assert.ok(Math.abs(barbell.properties!.mass - (bareMass + 2 * load)) <= 1e-9, `${kind} ${load}`);
      }
    }
  });

  test("loads the discs outward from each inner collar's outer face and keeps the heaviest load on the bar", (): void => {
    for (const [kind, length] of BARS) {
      const collar: number = BETWEEN / 2 + COLLAR;
      for (const side of [10, 100]) {
        const barbell = bar(kind, side).reader;
        const left = archetypeExtent(barbell, "x", ["discs-left"]);
        const right = archetypeExtent(barbell, "x", ["discs-right"]);
        assert.ok(Math.abs(left.low - collar) <= 1e-12 && Math.abs(right.high + collar) <= 1e-12, `${kind} ${side} against the collars`);
        assert.ok(left.high <= length / 2 + 1e-12 && right.low >= -length / 2 - 1e-12, `${kind} ${side} on the sleeves`);
      }
      const empty = bar(kind, 0).model;
      assert.equal(empty.parts.some(({ id }) => id.startsWith("discs")), false, `${kind} no discs on the empty bar`);
    }
  });

  test("turns each sleeve with its discs and its seat, and leaves the hands' shaft alone", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBarbell.create({
      ...GYM_INPUTS.barbell, kind: "mens", load: 20, disc: 0.45, stack: 0.05,
    }, 3)));
    const sites = ["leftGrip", "rightGrip", "leftSleeveMount", "rightSleeveMount"];
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["pose"], sites }));
    const frames = (state: Record<string, readonly number[]>) => {
      const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
      return sites.map((id) => pose.affordances.find((site) => site.id === id)!.frame);
    };
    const rest = frames({});
    const turned = frames({ spinLeft: [90] });
    // The quarter turn leaves every place and turns the left seat alone.
    sites.forEach((id, index) => {
      const { translation, rotation } = turned[index]!;
      const before = rest[index]!;
      assert.ok(Math.abs(translation.x - before.translation.x) <= 1e-12, `${id} place`);
      const half = Math.abs(
        rotation.x * before.rotation.x + rotation.y * before.rotation.y
        + rotation.z * before.rotation.z + rotation.w * before.rotation.w,
      );
      assert.ok(Math.abs(half - (id === "leftSleeveMount" ? Math.SQRT1_2 : 1)) <= 1e-9, `${id} turn`);
    });
  });

  test("names a grip outside the collars and reports overlong stacks without clipping", (): void => {
    const params = { ...GYM_INPUTS.barbell, kind: "womens" } as const;
    const invalid = compiler.model.compile(AutoMovieArchetypeBarbell.create({
      ...params, grip: BETWEEN + 0.1,
    }, 3));
    const faults = requireDrawnFaults(invalid);
    assert.ok(faults.some(({ segments }) => segments.at(-1) === "grip"));
    for (const [row, reason] of [
      [{ grip: 1.25, hand: 0.1 }, /closes on the shaft and not on a sleeve/],
      [{ load: 100, disc: 0.45, stack: 0.33 }, /leftSleeveMount reaches .* out of sleeve-left/],
      [{ load: 10, disc: 0.45 }, /The discs of one side have a thickness/],
    ] as const)
      assertArchetypeFault(AutoMovieArchetypeBarbell.create({ ...params, ...row }, 3), reason);
  });

  test("sets either hand by the stated grip and leaves the shaft between the collars", (): void => {
    const { reader, site } = prepareArchetype(AutoMovieArchetypeBarbell.create({
      ...GYM_INPUTS.barbell, kind: "mens", load: 0, grip: 0.6,
    }, 3));
    assertNear(site("leftGrip").x, 0.3, "left hand");
    assertNear(site("rightGrip").x, -0.3, "right hand");
    assertNear(archetypeExtent(reader, "x", ["shaft"]).size, BETWEEN, "shaft");
  });

  test("bends the shaft of a bar with a whip by its channel, level at rest, and no other bar", (): void => {
    const params = { ...GYM_INPUTS.barbell, kind: "mens", load: 100, disc: 0.45, stack: 0.27 } as const;
    assert.equal(AutoMovieArchetypeBarbell.create(params).bends, undefined);
    const declaration = AutoMovieArchetypeBarbell.create({ ...params, whip: 0.04 });
    assert.deepEqual(declaration.bends!.map(({ part, by }) => [part, by!.coordinate.of]), [["shaft", "whip"]]);
    const publication = requireArchetypeFixture(compiler.model.compile(declaration));
    const sites = ["leftGrip", "rightGrip", "leftEnd", "rightEnd"];
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["pose"], sites }));
    const { affordances } = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
    // At rest the bar is level from end to end.
    for (const { id, frame } of affordances) assert.ok(Math.abs(frame.translation.y) <= 1e-9, `${id} at rest`);
  });

  test("builds a bar of another make at every size its author states", (): void => {
    // A long powerlifting bar: thicker, with narrower collars and wider sleeves.
    const own = {
      ...GYM_INPUTS.barbell, length: 2.4, diameter: 0.029, mass: 25,
      between: 1.32, shoulder: 0.02, sleeve: 0.052, load: 60, disc: 0.4, stack: 0.12,
    } as const;
    const { model, reader, affordance, site } = prepareArchetype(AutoMovieArchetypeBarbell.create(own));
    assertNear(archetypeExtent(reader, "x").size, 2.4, "length");
    assertNear(model.properties!.mass, 25 + 2 * 60, "mass");
    assertNear(affordance("leftGrip").aperture!, 0.029, "shaft");
    assertNear(archetypeExtent(reader, "x", ["sleeve-left"]).low, 0.66, "sleeve from the collar");
    assertNear(archetypeExtent(reader, "y", ["sleeve-left"]).size, 0.052, "sleeve");
    assertNear(archetypeExtent(reader, "x", ["discs-left"]).low, 0.68, "discs against the collar");
    assertNear(site("rightSleeveMount").x, -0.8, "the next plate's seat");
    assertArchetypeFault(AutoMovieArchetypeBarbell.create({ ...own, stack: 0.55 }), /leftSleeveMount reaches .* out of sleeve-left/);
    assertArchetypeFault(AutoMovieArchetypeBarbell.create({ ...own, grip: 1.28 }), /closes on the shaft and not on a sleeve/);
    assertArchetypeFault(AutoMovieArchetypeBarbell.create({ ...own, disc: 0.05 }), /spanning the sleeve/);
  });
});
