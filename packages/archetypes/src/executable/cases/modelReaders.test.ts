import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { impactBottle } from "./internal/impactBottle";
import { MUG_INPUTS } from "./internal/MUG_INPUTS";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function impact(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["broken"], sites: [],
  }));
  return { model: publication.model, reader };
}

function bottle(fill: number) {
  return impact(AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/modelReaders.test.ts", line: 25, column: 17 },  ...impactBottle(fill) }));
}

function door() {
  return impact(AutoMovieArchetypeDoor.create({ location: { file: "src/executable/cases/modelReaders.test.ts", line: 29, column: 17 },  hinge: "right", hardware: "lever", kind: "hinged" }, 31));
}

function strike({ reader }: ReturnType<typeof impact>, energy: number, z = 2) {
  return reader.read({
    type: "broken", state: {}, hit: { energy, momentum: { x: 0, y: 0, z } },
  });
}

test("parts a broken bottle and door into pieces that keep the mass and the blow's momentum", (): void => {
  for (const [subject, energy] of [[bottle(1), 30], [door(), 80]] as const) {
    const { model } = subject;
    const { split } = requireArchetypeFixture(strike(subject, energy));
    assert.ok(split?.remainder);
    const pieces = [split.remainder, ...split.fragments.map(({ model }) => model)];
    near(pieces.reduce((sum, piece) => sum + piece.properties!.mass, 0), model.properties!.mass, `${model.id} mass`);
    assert.deepEqual(
      pieces.flatMap(({ parts }) => parts.map(({ id }) => id)).sort(),
      model.parts.map(({ id }) => id).sort(),
    );
    near(split.velocity.x, 0, `${model.id} across`);
    near(split.velocity.z * model.properties!.mass, 2, `${model.id} along`);
  }
});

test("breaks a bottle and a door only from their declared energy up", (): void => {
  for (const [subject, threshold] of [[bottle(0), 40], [bottle(1), 30], [door(), 80]] as const) {
    assert.equal(requireArchetypeFixture(strike(subject, threshold - 1)).split, null);
    assert.ok(requireArchetypeFixture(strike(subject, threshold)).split?.remainder);
  }
  const full = bottle(1);
  const before = requireArchetypeFixture(strike(full, 30));
  for (const [energy, z] of [[-1, 2], [30, 1000]] as const)
    assert.ok(!strike(full, energy, z).success, `${energy} J with ${z} kg m/s`);
  const after = requireArchetypeFixture(strike(full, 30));
  assert.deepEqual(after, before);
  const kept = after.split!.remainder!.affordances.map(({ id }) => id);
  for (const id of ["neck", "mouth", "lip"]) assert.ok(kept.includes(id), id);
  assert.ok(!kept.includes("body"));

  // Neither the unmeasured fill nor a 330 ml catalogue bottle inherits
  // the fracture energy of a full half-litre specimen.
  for (const subject of [
    bottle(0.5),
    impact(AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/modelReaders.test.ts", line: 73, column: 12 },  ...MUG_INPUTS })),
    impact(AutoMovieArchetypeDrinkware.create({ location: { file: "src/executable/cases/modelReaders.test.ts", line: 74, column: 12 },
      kind: "beerBottle", model: "oi30416", wall: 0.0025, neckHeight: 0.06,
      fill: 1, fullContents: 0.33,
    })),
  ]) assert.equal(requireArchetypeFixture(strike(subject, 1000)).split, null, subject.model.id);
});

function stockBow() {
  return requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeBow.create({
      location: { file: "src/executable/cases/modelReaders.test.ts", line: 83, column: 5 },
      kind: "crossbow", triggerTravel: 0.004, spanning: "cranequin",
    }, 7),
  ));
}

test("reads a measured friction for a part's surface and reports an unmeasured pair", () => {
  const crossbow = stockBow();
  const part = "upperLimb";
  assert.equal(requireArchetypeFixture(
    compiler.model.product(crossbow, { type: "surface", part }),
  ), "steel");
  // OpenStax University Physics, Table 6.1: dry steel on steel, 0.6 and 0.3.
  const pair = requireArchetypeFixture(
    compiler.model.product(crossbow, { type: "friction", part, against: "steel" }),
  );
  assert.equal(pair.static, 0.6);
  assert.equal(pair.kinetic, 0.3);
  const unmeasured = compiler.model.product(crossbow, { type: "friction", part, against: "glass" });
  // Glass has nothing against itself, so steel on steel is taken for the pair.
  assert.ok(unmeasured.success);
  assert.equal(unmeasured.value.static, 0.6);
  assert.equal(unmeasured.value.kinetic, 0.3);
  const [assumed] = unmeasured.warnings!;
  assert.equal(assumed!.value, "glass");
  assert.equal(assumed!.kind, "missing");
  assert.equal(assumed!.producer, "model.friction");
  assert.deepEqual(assumed!.segments, ["against"]);
  assert.ok(assumed!.path.endsWith(".against"));
});

test("both string spans keep their rest lengths as the crank drives the display", () => {
  const model = stockBow();
  const reader = requireArchetypeFixture(
    compiler.model.prepare(model, { tables: ["state", "span"], sites: [] }),
  );
  const { turns, travel } = AutoMovieArchetypeBow.CROSSBOW;
  for (const line of ["string-upper", "string-lower"]) {
    const at = (angle: number) => requireArchetypeFixture(reader.read({
      type: "span", line, state: { crank: [angle] },
    })).span.length;
    const rest = at(0);
    assert.ok(rest > 0);
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      const angle = 360 * turns * fraction;
      const { state } = requireArchetypeFixture(reader.read({ type: "state", state: { crank: [angle] } }));
      near(state.string![0]!, travel * fraction, "string travel");
      near(at(angle), rest, line);
    }
    requireDrawnFaults(reader.read({ type: "span", line, state: { string: [travel] } }));
    near(at(0), rest, "rest after reported follower");
  }
});

/** A barrier: one top surface of a stated size and a stated mass. */
function barrier() {
  return requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeJerseyBarrier.create({ location: { file: "src/executable/cases/modelReaders.test.ts", line: 134, column: 28 }, length: 3 }, 4)),
  );
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    `${label}: ${actual}, ${expected} expected`,
  );
}

test("reads a surface's site over its extent, its middle when unstated", (): void => {
  const model = barrier();
  const contact = model.model.affordances.find(({ id }) => id === "top")!;
  const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["site"], sites: ["top"] }));
  const site = (u?: number, v?: number) => reader.read({
    type: "site", state: {}, id: "top", u, v,
    placement: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  });
  const middle = requireArchetypeFixture(site()).frame.translation;
  near(middle.x, contact.frame.translation.x, "middle x");
  near(middle.z, contact.frame.translation.z, "middle z");
  const from = requireArchetypeFixture(site(0, 0)).frame.translation;
  const to = requireArchetypeFixture(site(1, 1)).frame.translation;
  near(Math.abs(to.x - from.x), contact.width!, "across");
  near(Math.abs(to.z - from.z), contact.depth!, "deep");
  near(to.y, from.y, "level");
  assert.ok(!site(2, 0).success);
});

test("adds its mass times the square of a line's offset to its moment", (): void => {
  const model = barrier();
  const about = (z: number): number =>
    requireArchetypeFixture(
      compiler.model.product(model, { type: "moment", point: { x: 0, y: 0, z }, direction: { x: 1, y: 0, z: 0 } }),
    );
  // Parallel lines a metre apart, as the parallel-axis theorem relates them.
  near(
    about(-1) + about(1) - 2 * about(0),
    2 * model.model.properties!.mass,
    "parallel axis",
  );
});
