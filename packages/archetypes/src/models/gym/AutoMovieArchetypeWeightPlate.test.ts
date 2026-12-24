import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeWeightPlate } from "./AutoMovieArchetypeWeightPlate";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const location = { file: "src/models/gym/AutoMovieArchetypeWeightPlate.test.ts", line: 11, column: 18 };

/** A bumper, a thin change plate and a plate with openings. */
const PLATES: readonly Omit<AutoMovieArchetypeWeightPlate.IParams, "location">[] = [
  GYM_INPUTS.weightPlate,
  { diameter: 0.16, thickness: 0.012, bore: 0.05, mass: 1.25, material: "iron" },
  GYM_INPUTS.gripPlate,
];

function prepare(params: Omit<AutoMovieArchetypeWeightPlate.IParams, "location">) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeWeightPlate.create({ location, ...params }),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const site = (id: string) => {
    const found = publication.model.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found;
  };
  return { model: publication.model, reader, site };
}

function near(actual: number, expected: number, what: string, within = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= within, `${what}: ${actual} instead of ${expected}`);
}

/** The direction a unit quaternion turns local `+Y` to. */
function up({ x, y, z, w }: { x: number; y: number; z: number; w: number }) {
  return { x: 2 * (x * y - w * z), y: 1 - 2 * (x * x + z * z), z: 2 * (y * z + w * x) };
}

describe("AutoMovieArchetypeWeightPlate", (): void => {
  test("stands each plate on its rim at its own size and weight", (): void => {
    for (const params of PLATES) {
      const { model, reader } = prepare(params);
      near(archetypeExtent(reader, "y").low, 0, "on the floor");
      near(archetypeExtent(reader, "y").size, params.diameter, "diameter");
      near(archetypeExtent(reader, "z").size, params.thickness, "thickness");
      near(model.properties!.mass, params.mass, "mass");
    }
  });

  test("runs both holes the same way through the plate, one thickness apart", (): void => {
    for (const params of PLATES) {
      const { site } = prepare(params);
      const [bore, next] = [site("bore"), site("next")];
      near(next.frame.translation.z - bore.frame.translation.z, params.thickness, "thickness");
      for (const seat of [bore, next]) {
        near(seat.frame.translation.y, params.diameter / 2, `${seat.id} on the axis`);
        near(up(seat.frame.rotation).z, 1, `${seat.id} along +Z`);
        near(seat.radius ?? 0, params.bore / 2, `${seat.id} radius`);
      }
    }
  });

  test("gives a barbell's two sleeves a seat for it, past any discs already on them", (): void => {
    for (const load of [{ load: 0 }, { load: 20, stack: 0.05, disc: 0.45 }]) {
      const bar = requireArchetypeFixture(compiler.model.compile(
        AutoMovieArchetypeBarbell.create({ location, ...GYM_INPUTS.barbell, kind: "mens", ...load }, 1),
      )).model;
      // The rules set 1.31 m between the inner collars, each 30 mm wide.
      const first = 1.31 / 2 + 0.03;
      for (const [id, side] of [["sleeveLeft", 1], ["sleeveRight", -1]] as const) {
        const sleeve = bar.affordances.find((site) => site.id === id)!;
        near(sleeve.frame.translation.x, side * (first + (load.stack ?? 0)), `${id} place`);
        near(up(sleeve.frame.rotation).x, side, `${id} runs out of the bar`);
        assert.ok(GYM_INPUTS.weightPlate.bore / 2 >= (sleeve.radius ?? Infinity), `${id} fits the hole`);
      }
    }
  });

  test("holds the rim on both sides and the rim outside each opening", (): void => {
    const params = GYM_INPUTS.gripPlate;
    const { site } = prepare(params);
    for (const [ids, away, rise] of [
      [["rimLeft", "rimRight"], params.diameter / 2, 0],
      [["openingLeft", "openingRight"], (params.openings.outer + params.diameter / 2) / 2, params.openings.rise],
    ] as const) {
      const angle = (rise * Math.PI) / 180;
      ids.forEach((id, index) => {
        const side = index === 0 ? 1 : -1;
        const { frame, aperture } = site(id);
        near(frame.translation.x, side * away * Math.cos(angle), `${id} x`);
        near(frame.translation.y, params.diameter / 2 + away * Math.sin(angle), `${id} y`);
        near(up(frame.rotation).x, side * Math.cos(angle), `${id} faces out of the plate`);
        assert.equal(aperture, params.thickness);
      });
    }
    const plain = prepare(GYM_INPUTS.weightPlate).model.affordances;
    assert.ok(plain.every(({ id }) => !id.startsWith("opening")));
  });

  test("reports openings that leave no rim, no ring or no web", (): void => {
    const { openings, ...params } = GYM_INPUTS.gripPlate;
    for (const [change, reason] of [
      [{ outer: 0.23 }, /rim to hold/],
      [{ inner: 0.02 }, /ring round the bore/],
      [{ span: 140 }, /web is left above/],
    ] as const) {
      const faulty = compiler.model.compile(AutoMovieArchetypeWeightPlate.create({
        location, ...params, openings: { ...openings, ...change },
      }));
      const faults = requireDrawnFaults(faulty);
      assert.ok(faults.some((error) => reason.test(error.reason)));
    }
  });
});
