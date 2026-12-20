import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelReader, IAutoMovieModelSiteRequest } from "@automovie/interface";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";
import { AutoMovieArchetypeDrinkware } from "./AutoMovieArchetypeDrinkware";

function bottle(height: number) {
  return AutoMovieArchetypeDrinkware.create({ location: { file: "src/models/props/container/AutoMovieArchetypeDrinkware.test.ts", line: 12, column: 10 },
    id: "water", kind: "waterBottle", diameter: 0.065, neckDiameter: 0.028,
    neckHeight: 0.059, height, wall: 0.0004, mass: 0.0225,
    fullContents: 0.5, fill: 0.5,
  });
}

function site(id: string): IAutoMovieModelSiteRequest {
  return {
    type: "site", id, state: {},
    placement: {
      translation: { x: 1, y: 0.8, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function read(reader: IAutoMovieModelReader, id: string) {
  return requireArchetypeFixture(reader.read(site(id))).frame.translation;
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

test("a bottle edit preserves the carton grips and earlier mouth placement", (): void => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  try {
    const carton = AutoMovieArchetypeBox.create({ location: { file: "src/models/props/container/AutoMovieArchetypeDrinkware.test.ts", line: 46, column: 20 },
      id: "carton", width: 0.43, height: 0.33, depth: 0.36, mass: 0.6, sideHandles: true,
    });
    const start = performance.now();
    assert.ok(requireArchetypeFixture(compiler.replace([carton, bottle(0.197)])));
    const prepare = (id: string, sites: string[]) =>
      requireArchetypeFixture(compiler.model.prepare(id, { tables: ["site"], sites }));
    const water = requireArchetypeFixture(compiler.model.compile("water"));
    near(water.model.properties!.mass, 0.2725);
    const original = prepare("water", ["body", "mouth"]);
    const grips = prepare("carton", ["left", "right"]);
    const prepared = performance.now();
    near(read(original, "mouth").y, 0.997);
    near(read(original, "body").y, 0.869);
    const initial = executions.length;
    assert.ok(initial > 0);
    const iterations = 128;
    const batchStart = performance.now();
    for (let i = 0; i < iterations; i++) {
      const reverse = i % 2 !== 0;
      const [first, second] = grips.batch([
        site(reverse ? "right" : "left"), site(reverse ? "left" : "right"),
      ]);
      near(requireArchetypeFixture(first).frame.translation.x, reverse ? 0.72 : 1.28);
      near(requireArchetypeFixture(second).frame.translation.x, reverse ? 1.28 : 0.72);
      near(read(original, "mouth").y, 0.997);
    }
    const batchEnd = performance.now();
    assert.equal(executions.length, initial);
    const [before, unavailable, after] = original.batch([site("mouth"), site("neck"), site("body")]);
    near(requireArchetypeFixture(before).frame.translation.y, 0.997);
    assert.ok(!unavailable.success);
    near(requireArchetypeFixture(after).frame.translation.y, 0.869);
    assert.ok(!compiler.add(carton).success);
    near(read(grips, "left").x, 1.28);
    const editStart = performance.now();
    assert.ok(requireArchetypeFixture(compiler.update(bottle(0.229))));
    const unchanged = prepare("carton", ["left", "right"]);
    near(read(unchanged, "right").x, 0.72);
    assert.equal(executions.length, initial, "unrelated carton work reran");
    const revised = prepare("water", ["mouth"]);
    near(read(revised, "mouth").y, 1.029);
    near(read(original, "mouth").y, 0.997);
    assert.ok(executions.length > initial);
    console.info({
      prepareMs: prepared - start, initialExecutions: initial,
      siteReads: iterations * 3, readMs: batchEnd - batchStart,
      editMs: performance.now() - editStart, editExecutions: executions.slice(initial),
    });
  } finally {
    compiler.close();
  }
});
