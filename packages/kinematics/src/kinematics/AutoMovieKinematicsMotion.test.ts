import type { IAutoMovieCompilerMotion, IAutoMovieFluidDomain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotion } from "../index";

test("motion bindings keep inspections and fluid readers isolated across requests", (): void => {
  const firstCheck = (): never => assert.fail("Binding must not read the first placement.");
  const otherCheck = (): never => assert.fail("Binding must not read the other placement.");
  const bind: () => IAutoMovieCompilerMotion = AutoMovieKinematicsMotion.install(firstCheck);
  const first: IAutoMovieCompilerMotion = bind();
  const other: IAutoMovieCompilerMotion = AutoMovieKinematicsMotion.install(otherCheck)();
  assert.equal(Reflect.set(first.audit.inspection, "continuity", otherCheck), false);
  assert.equal(bind().audit.inspection.continuity, firstCheck);
  assert.equal(other.audit.inspection.continuity, otherCheck);
  assert.equal(Reflect.set(first.physics, "fluid", undefined), false);
  assert.equal(Reflect.set(first.audit, "inspection", undefined), false);
  assert.equal(Reflect.set(first, "physics", undefined), false);
  assert.equal(bind().audit.inspection.classify("displayed", 0.1, 0, 0.2), "permitted");
  assert.equal(other.audit.inspection.classify("proxy", 0.1, 0, 0.2), "proxy");
  function prepare(
    family: IAutoMovieCompilerMotion,
    count: number,
    alongX: boolean,
  ): NonNullable<ReturnType<IAutoMovieCompilerMotion["physics"]["fluid"]>["value"]> {
    const domain: IAutoMovieFluidDomain = {
      version: 1, id: "channel", units: "meter",
      grid: {
        columns: alongX ? count : 1, rows: alongX ? 1 : count,
        cellX: 1, cellZ: 2, origin: { x: 3, y: 0, z: -2 },
      },
      solver: { fixedStepDuration: 0.125, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: count },
      boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
      bed: Array<number>(count).fill(0), depth: Array<number>(count).fill(1), solid: Array<boolean>(count).fill(false),
      sources: [], drains: [], emitters: [],
    };
    const result = family.physics.fluid({
      feature: {
        id: "water", environment: "site", space: "ground", domain: domain.id,
        mode: "simulated", boundaries: [], material: null,
      },
      domain,
    });
    assert.ok(result.success);
    return result.value;
  }
  const narrow = prepare(first, 2, true);
  const long = prepare(other, 5, false);
  for (const reader of [narrow, long, narrow]) {
    const samples = reader.batch([{ time: 0.5 }, { time: 0 }, { time: 0.5 }]);
    assert.deepEqual(samples.map(({ value }) => value?.state.step), reader === narrow ? [2, 0, 2] : [4, 0, 4]);
    assert.deepEqual(samples.map((sample) => sample.warnings?.map(({ kind }) => kind) ?? []),
      reader === narrow ? [["uncalculated"], [], ["uncalculated"]] : [[], [], []]);
  }
});
