import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentLayout, AutoMovieEnvironmentLift } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("rejects an undeclared entrance even when a site has its name", () => {
  using compiler = new AutoMovieCompiler();
  const finish = { color: "#817666", roughness: 0.6 };
  const read = (owner: AutoMovieCompiler, entrance: string) => {
    const content = AutoMovieEnvironmentLift.lift({
      car: plainBox([1, 0.2, 1]), runs: "top",
      entrances: { front: { site: "top" } },
      build: { wall: 0.05, slab: 0.05, landing: finish, shaft: finish },
      rest: { stop: "upper", doors: "closed" }, gap: 0.15, landingDepth: 1.5, unlocking: 0.35,
      stops: { lower: { height: 0, entrance }, upper: { height: 3, entrance: "front" } },
    });
    const result = owner.environment.compile({
      type: "environment", id: "house", entries: [{ type: "place", id: "lift", content }],
    });
    assert.ok(result.value);
    const landing = (id: string) => result.value?.placements.find(({ path }) =>
      path[1] === "stops" && path[2] === id && path[3] === "landing")?.frame;
    return { lower: landing("lower"), upper: landing("upper"), errors: result.success ? [] : result.errors };
  };
  const first = read(compiler, "front");
  assert.deepEqual(first.errors, []);
  assert.ok(first.lower && first.upper);
  const missing = read(compiler, "top");
  assert.ok(missing.errors.some(({ segments, reason }) =>
    segments.includes("lower") && segments.at(-1) === "entrance" && reason.includes("top")));
  assert.equal(missing.lower, undefined);
  assert.deepEqual(missing.upper, first.upper);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, "top"), missing);
  assert.deepEqual(read(compiler, "front"), first);
});

test("applies the same car and landing plate demands to both lift declarations", () => {
  using compiler = new AutoMovieCompiler();
  const read = (mount: string, layout: boolean) => {
    const finish = { color: "#85846a", roughness: 0.6 };
    const car = plainBox([1, 0.2, 1]);
    const installation = {
      entrances: { front: { site: "top" } },
      build: { wall: 0.05, slab: 0.05, landing: finish, shaft: finish },
      rest: { stop: "low", doors: "closed" }, gap: 0.15, landingDepth: 1.5, unlocking: 0.35,
      call: { model: { part: plainBox([0.05, 0.1, 0.02], { mount }) }, y: 1 },
    } as const;
    const high = { entrance: "front", height: 3 };
    const content = layout
      ? AutoMovieEnvironmentLayout.lift({
        ...installation, car: { part: car }, stops: { low: 0, high: { ...high, type: "height" } },
      })
      : AutoMovieEnvironmentLift.lift({ ...installation, car, stops: { low: 0, high } });
    const result = compiler.environment.compile({
      type: "environment", id: "house", entries: [{ type: "place", id: "lift", content }],
    });
    assert.ok(result.value, JSON.stringify(!result.success && result.errors));
    return {
      frames: result.value.placements.map(({ path, frame }) => ({ path, frame })),
      errors: result.success ? [] : result.errors,
      warnings: result.warnings ?? [],
    };
  };
  const before = read("mount", false);
  assert.deepEqual(before.errors, []);
  assert.deepEqual(before, read("mount", true));
  const missing = read("other", false);
  assert.ok(missing.errors.some(({ reason }) => /mount/i.test(reason)));
  assert.ok(missing.frames.some(({ path }) => path.includes("cab")));
  assert.deepEqual(missing, read("other", true));
  assert.deepEqual(read("mount", false), before);
});
