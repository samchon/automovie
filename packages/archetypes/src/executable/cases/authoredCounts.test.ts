import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FIELD_IMPLEMENTS_ASH } from "../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_WORM } from "../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import type { IAuthoredCount } from "../../internal/test/archetypes/IAuthoredCount";
import { assertAuthoredCount } from "../../internal/test/archetypes/assertAuthoredCount";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStairs as Stairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWindow as Window } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeLadder as Ladder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeRoundabout as Roundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeStageWorm as Worm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeLariat as Lariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";

const near = (actual: number, expected: number, label: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);

const COUNTED: Readonly<Record<string, IAuthoredCount>> = {
  "a ladder without rungs": {
    part: (rungs) => Ladder.part({ kind: "fixed", spacing: 0.3, mass: 1.4, rungs }),
    input: "rungs",
    least: 1,
    built: (count) => count,
    group: /rung/,
    named: /^rung/,
    // Two rails of one spacing, each half a kilogram.
    kg: 1,
  },
  "a roundabout without bars": {
    part: (bars) => Roundabout.part({ bars }),
    input: "bars",
    least: 1,
    built: (count) => count,
    group: /bar/,
    named: /^(bar|foot)\d/,
    kg: 290,
  },
  "stairs without steps": {
    part: (steps) => Stairs.part({ steps }),
    input: "steps",
    least: 2,
    // The landing is the last step.
    built: (count) => count - 1,
    group: /flight\/step/,
    named: /^step/,
    // The landing stands one riser high.
    kg: 40,
  },
  "a lariat without coils": {
    part: (turns) => Lariat.part({ turns }),
    input: "turns",
    least: 1,
    built: (count) => count,
    group: /coil\d/,
    named: /^coils$/,
    kg: 0.6,
  },
  "a lariat without rings": {
    part: (lengths) => Lariat.part({ lengths, turns: 3 }),
    input: "lengths",
    least: 4,
    // Three coils and the loop.
    built: () => 4,
    group: /coil\d|^loop/,
    named: /^(coils|loop)$/,
    kg: 0.6,
  },
};

describe("authored counts", () => {
  for (const [name, row] of Object.entries(COUNTED))
    test(`reports ${name}`, () => assertAuthoredCount(row));

  test("bends every ring of a lariat in as many straight lengths as stated", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [lengths, each] of [[undefined, 16], [4, 4], [9, 9]] as const) {
        const { model } = buildPart(compiler, Lariat.part({ lengths, turns: 3 }));
        const rings = model.parts.filter(({ id }) => /coil\d|^loop/.test(id));
        assert.equal(rings.length, 4 * each, `${lengths}`);
      }
    } finally {
      compiler.close();
    }
  });

  test("stands every bar of a roundabout on its platform at an equal distance from the next", () => {
    const small = { radius: 0.1, inboard: 0.05, spindleRadius: 0.02, height: 0.2 };
    const fixture = openPartFixture({
      eight: Roundabout.part({ ...small, bars: 8 }),
      twelve: Roundabout.part({ ...small, bars: 12 }),
    });
    try {
      for (const [id, bars, chord] of [
        ["eight", 8, 0.0382683432],
        ["twelve", 12, 0.0258819045],
      ] as const)
        for (let bar = 0; bar < bars; ++bar) {
          const [x, y, z] = fixture.port(id, `foot${bar}`).at;
          const [nextX, , nextZ] = fixture.port(id, `foot${(bar + 1) % bars}`).at;
          near(y, small.height, `foot ${bar} of ${id}`);
          near(Math.hypot(nextX - x, nextZ - z), chord, `bars ${bar} of ${id}`);
        }
    } finally {
      fixture.close();
    }
  });

  test("breaks the pane of a window at its stated energy", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const whole = buildPart(compiler, Window.part());
      assert.equal(whole.model.fractures.length, 0);
      const { model, told } = buildPart(compiler, Window.part({ fractureEnergy: 50 }));
      assert.deepEqual(told, []);
      assert.equal(model.contact?.fracture, 50);
      assert.deepEqual(model.fractures.map(({ parts }) => parts.length), [1]);
      assert.match(model.fractures[0]!.parts[0]!, /pane$/);
      for (const energy of [0, -1]) {
        const refused = buildPart(compiler, Window.part({ fractureEnergy: energy }));
        assert.deepEqual(refused.told, [["fracture", energy]]);
        assert.deepEqual(refused.parts, whole.parts);
      }
    } finally {
      compiler.close();
    }
  });

  test("leans a ladder as far as it is long and reports what goes beyond", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [lean, told] of [
        [0, []],
        [0.9999, []],
        [1, [["lean", 1]]],
        [1.5, [["lean", 1.5]]],
        [-0.25, [["lean", -0.25]]],
      ] as const) {
        const ladder = buildPart(compiler, Ladder.part({ kind: "leaning", rungs: 3, spacing: 0.3, lean }));
        assert.deepEqual(ladder.told, told, `${lean}`);
        assert.equal(ladder.parts.filter((id) => /rung/.test(id)).length, 3, `${lean}`);
      }
    } finally {
      compiler.close();
    }
  });

  test("weighs the iron of a stage worm by its stated mass", () => {
    const { length, iron, mass, wormMass } = FIELD_IMPLEMENTS_WORM;
    const own = { length: 2, shaftDiameter: 0.04, ironLength: 0.25 };
    const cases = {
      published: Worm.part(),
      heavy: Worm.part({ ironMass: 2 * wormMass }),
      whole: Worm.part({ kg: 3, ironMass: 1 }),
      own: Worm.part({ ...own, ironMass: 1 }),
      ownHeavy: Worm.part({ ...own, ironMass: 2 }),
    };
    const fixture = openPartFixture(cases);
    try {
      const masses = (id: string) => {
        const parts = Object.entries(requireArchetypeFixture(fixture.compiler.model.product(
          { type: "reference", target: "part-model", id },
          { type: "masses" },
        )));
        const sum = (rows: typeof parts) => rows.reduce((total, [, kg]) => total + kg, 0);
        const forged = parts.filter(([part]) => part.startsWith("iron:"));
        return { iron: sum(forged), staff: sum(parts) - sum(forged) };
      };
      const ash = FIELD_IMPLEMENTS_ASH * Math.PI * (own.shaftDiameter / 2) ** 2 *
        (own.length - own.ironLength);
      for (const [id, ironKg, staffKg] of [
        ["published", wormMass, mass - wormMass],
        ["heavy", 2 * wormMass, mass - wormMass],
        ["whole", 1, 2],
      ] as const) {
        near(masses(id).iron, ironKg, `${id} iron`);
        near(masses(id).staff, staffKg, `${id} staff`);
        near(fixture.weigh(id).mass, ironKg + staffKg, `${id} total`);
      }
      // A drawn staff has flat sides, so its own mass is a little below that of a round one.
      const turned = masses("own");
      near(turned.iron, 1, "own iron");
      assert.ok(turned.staff <= ash * (1 + 1e-9) && turned.staff > 0.9 * ash, `${turned.staff} of ${ash}`);
      near(masses("ownHeavy").iron, 2, "own heavy iron");
      near(masses("ownHeavy").staff, turned.staff, "the staff keeps its ash");

      // The iron keeps its own centre, so more of it draws the whole down by the lever of the two.
      const height = (id: string): number => fixture.weigh(id).centre[1];
      const staffY = iron + 0.5 * (length - iron);
      const ironY = (id: keyof typeof cases, ironKg: number, staffKg: number): number =>
        ((ironKg + staffKg) * height(id) - staffKg * staffY) / ironKg;
      const light = ironY("published", wormMass, mass - wormMass);
      near(ironY("heavy", 2 * wormMass, mass - wormMass), light, "the centre of the iron");
      assert.ok(light > 0 && light < iron, `${light}`);
      assert.ok(height("heavy") < height("published"));
    } finally {
      fixture.close();
    }
  });
});
