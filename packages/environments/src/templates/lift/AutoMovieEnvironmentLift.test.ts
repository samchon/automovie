import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentLayout, AutoMovieEnvironmentLift } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { plainDoor } from "../../internal/test/place-changes/plainDoor";

test("reads each stop and entrance once and couples only corresponding landing leaves", () => {
  const finish = { color: "#817666", roughness: 0.6 };
  const doors = (joints: readonly string[]) => ({
    type: "model", model: { part: plainDoor() }, aperture: "way", joints,
  }) as const;
  const installation = {
    car: { part: plainDoor() }, runs: "axle",
    entrances: {
      front: { site: "gate", joints: ["left", "right"], doors: doors(["a", "b", "spare"]) },
      rear: { site: "back", joints: ["right", "left"], doors: doors(["c"]) },
    },
    build: { wall: 0.05, slab: 0.05, landing: finish, shaft: finish },
    rest: { stop: "low", doors: "closed" }, gap: 0.15, landingDepth: 1.5, unlocking: 0.35,
  } as const;
  for (const layout of [true, false]) {
    const reads: string[] = [];
    const stops = {
      get low() {
        reads.push("low");
        return 0;
      },
      get high() {
        reads.push("high");
        return {
          type: "height" as const, height: 3,
          get entrance() {
            reads.push("high.entrance");
            return "rear";
          },
        };
      },
      get roof() {
        reads.push("roof");
        return {
          anchor: ["tower", "sill"] as const,
          get entrance() {
            reads.push("roof.entrance");
            return "gate";
          },
        };
      },
    };
    const lift = layout ? AutoMovieEnvironmentLayout.lift({ ...installation, stops })
      : AutoMovieEnvironmentLift.lift({ ...installation, stops });
    assert.deepEqual(reads, ["low", "high", "roof", "high.entrance", "roof.entrance"]);
    assert.equal(lift.cars[0]!.runs, "axle");
    assert.deepEqual(lift.stops?.map(({ id, at, entrance, doors }) => [id, at, entrance, doors?.fill.joints]), [
      ["low", 0, "front", ["a", "b", "spare"]],
      ["high", 3, "rear", ["c"]],
      ["roof", ["tower", "sill"], "gate", undefined],
    ]);
    const pair = (id: string, joint: string, car: string) => ({
      type: "sum",
      terms: [
        { coordinate: { thing: ["stops", id, "doors"], joint }, factor: 1 },
        {
          coordinate: { thing: ["stops", id], joint: "cab" }, factor: -1,
          table: { halfWidth: 0.35, plateau: 0.5 }, times: { thing: ["cab"], joint: car },
        },
      ],
      range: { least: 0, most: 0 },
    });
    assert.deepEqual(lift.couplings, [pair("low", "a", "left"), pair("low", "b", "right"), pair("high", "c", "right")]);
  }
});

test("both lift builders read an anchored sill once without consulting height", () => {
  const finish = { color: "#817666", roughness: 0.6 };
  for (const build of [AutoMovieEnvironmentLayout.lift, AutoMovieEnvironmentLift.lift]) {
    for (const fail of [false, true, false]) {
      const failure = new Error("unavailable sill");
      let reads = 0;
      const roof = new Proxy({
        entrance: "rear",
        get anchor() {
          ++reads;
          if (fail || reads > 1) throw failure;
          return ["tower", "sill"] as const;
        },
      }, {
        get(target, key, receiver) {
          assert.notEqual(key, "height");
          return Reflect.get(target, key, receiver);
        },
      });
      const declare = () => build({
        car: plainBox([1, 0.2, 1]), runs: "top",
        entrances: { front: { site: "top" }, rear: { site: "back" } },
        build: { wall: 0.05, slab: 0.05, landing: finish, shaft: finish },
        rest: { stop: "low", doors: "closed" }, gap: 0.15, landingDepth: 1.5, unlocking: 0.35,
        stops: { low: 0, roof },
      });
      if (fail) assert.throws(declare, (error) => error === failure);
      else {
        const lift = declare();
        assert.equal(lift.cars[0]!.runs, "top");
        assert.deepEqual(lift.stops?.map(({ id, entrance, at }) => [id, entrance, at]), [
          ["low", "front", 0], ["roof", "rear", ["tower", "sill"]],
        ]);
      }
      assert.equal(reads, 1);
    }
  }
});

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
