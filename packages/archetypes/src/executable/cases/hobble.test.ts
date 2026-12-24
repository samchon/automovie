import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeHobble } from "../../models/animals/equine/AutoMovieArchetypeHobble";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

/** A cannon's radius, metres. */
const CANNON: number = 0.03;

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function fit(cannon: number, strap: number) {
  return compiler.model.compile(AutoMovieArchetypeHobble.create(cannon, {
    location: { file: "src/executable/cases/hobble.test.ts", line: 15, column: 33 }, strap,
  }));
}

/** A fore hobble: a cuff round each cannon and a strap between them. */
describe("a fore hobble", (): void => {
  test("stands its cuffs the strap's length apart, the left one at +X", (): void => {
    const hobble = requireArchetypeFixture(
      fit(CANNON, 0.4),
    );
    const features = requireArchetypeFixture(compiler.model.product(hobble, { type: "features" }));
    const reader = requireArchetypeFixture(
      compiler.model.prepare(hobble, { tables: ["extent", "span"], sites: [] }),
    );
    const { span } = requireArchetypeFixture(reader.read({ type: "span", state: {}, line: "strap" }));
    assert.ok(Math.abs(span.length - (0.4 - 2 * (CANNON + 0.008))) <= 1e-9);
    assert.ok(!reader.read({ type: "span", state: {}, line: "missing" }).success);
    for (const [id, x] of [
      ["leftCuff", 0.2],
      ["rightCuff", -0.2],
    ] as const) {
      const staves = features.filter(({ source }) => source.path[0] === id);
      assert.ok(staves.length > 0, `${id} is missing`);
      const { min, max } = requireArchetypeFixture(reader.read({
        type: "extent", state: {}, parts: [id], along: { x: 1, y: 0, z: 0 },
      }));
      const middle = (min + max) / 2;
      assert.ok(Math.abs(middle - x) <= 1e-9, `${id} at ${middle}`);
    }
  });

  test("takes its cannon with its fitting", (): void => {
    const saved = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeHobble.create({ location: { file: "src/executable/cases/hobble.test.ts", line: 45, column: 30 }, cannon: CANNON, strap: 0.4 })),
    );
    const given = requireArchetypeFixture(
      fit(CANNON, 0.4),
    );
    assert.deepEqual(saved.model.parts, given.model.parts);
  });

  test("closes the author's own cuffs round a heavier leg", (): void => {
    const hobble = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeHobble.create({
      location: { file: "src/executable/cases/hobble.test.ts", line: 54, column: 68 },
      cannon: 0.045, strap: 0.5, build: { width: 0.08, thickness: 0.012, cord: 0.01, mass: 0.6 },
    })));
    const reader = requireArchetypeFixture(
      compiler.model.prepare(hobble, { tables: ["extent", "span"], sites: [] }),
    );
    const { span } = requireArchetypeFixture(reader.read({ type: "span", state: {}, line: "strap" }));
    assert.ok(Math.abs(span.length - (0.5 - 2 * 0.057)) <= 1e-9);
    const { min, max } = requireArchetypeFixture(reader.read({
      type: "extent", state: {}, parts: ["leftCuff"], along: { x: 0, y: 1, z: 0 },
    }));
    assert.ok(Math.abs(max - min - 0.08) <= 1e-9);
    assert.ok(Math.abs(hobble.model.properties!.mass - 0.6) <= 1e-9);
  });

  test("reports a cannon that is not positive, naming it", (): void => {
    const faulty = fit(0, 0.4);
    const faults = requireDrawnFaults(faulty);
    assert.ok(faults.some((issue) => issue.segments.includes("cannon")));
  });

  test("reports a strap too short for the two cuffs round the cannons", (): void => {
    // Two cannons and the leather round each take up this much.
    const cuffs: number = 2 * (CANNON + 0.008);
    const faulty = fit(CANNON, cuffs);
    const faults = requireDrawnFaults(faulty);
    assert.ok(faults.some((issue) => issue.segments.includes("strap")));
    assert.ok(
      fit(CANNON, cuffs + 0.01).success,
    );
  });
});
