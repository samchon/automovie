import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";
import { SceneBuild } from "./data/SceneBuild";

test("SceneBuild.lazyScene defers compiler work until composition or takes are read and caches once", (): void => {
  const modelSpy = vi.spyOn(AutoMovieCompiler.prototype, "model", "get");
  let builds: number = 0;
  try {
    const lazy = SceneBuild.lazyScene(
      {
        id: "lazy-unit-scene",
        title: "Lazy unit scene",
        summary: "Verifies deferred compilation.",
        setting: "everyday",
        roles: {},
        view: "front",
        needs: [],
      },
      (compiler) => {
        ++builds;
        const table = ArchetypeRegistry.build(
          "createTable",
          { kind: "dining", width: 1.2, depth: 0.8, height: 0.75, mass: 24 },
          1,
          compiler,
        );
        return SceneBuild.scene(
          {
            id: "lazy-unit-scene",
            title: "Lazy unit scene",
            summary: "Verifies deferred compilation.",
            setting: "everyday",
            roles: {},
            view: "front",
            needs: [],
          },
          "lazy-unit-scene",
          [],
          [SceneBuild.object("table", "createTable", undefined, 0, table.affordance("top").frame.translation.y, 0)],
        );
      },
    );

    assert.equal(lazy.id, "lazy-unit-scene");
    assert.deepEqual(lazy.cast, []);
    assert.equal(builds, 0, "constructing a lazy scene and reading metadata runs zero builders");
    assert.equal(modelSpy.mock.calls.length, 0, "constructing a lazy scene invokes zero compiler.model reads");
    assert.equal(typeof Object.getOwnPropertyDescriptor(lazy, "composition")?.get, "function");

    const first = lazy.composition;
    assert.ok(first !== null);
    assert.equal(builds, 1, "first composition read realizes the lazy scene once");
    assert.ok(modelSpy.mock.calls.length > 0, "realizing the lazy scene uses the threaded compiler");
    assert.equal(Object.getOwnPropertyDescriptor(lazy, "composition")?.get, undefined, "composition becomes a plain own property");
    assert.equal(Object.getOwnPropertyDescriptor(lazy, "takes")?.get, undefined, "takes becomes a plain own property");

    const callsAfterFirst = modelSpy.mock.calls.length;
    assert.strictEqual(lazy.composition, first, "subsequent composition reads return the cached object");
    assert.ok(lazy.takes.length > 0, "takes are realized alongside composition");
    assert.equal(builds, 1, "subsequent reads do not re-run the builder");
    assert.equal(modelSpy.mock.calls.length, callsAfterFirst, "subsequent reads do not recompile");
  } finally {
    modelSpy.mockRestore();
  }
});

test("importing SCENES constructs zero compiler sessions at module load and realizes lazy scenes on first read", async (): Promise<void> => {
  const modelCompileSpy = vi.spyOn(AutoMovieCompiler.prototype, "model", "get");
  const motionSpy = vi.spyOn(AutoMovieCompiler.prototype, "motion", "get");
  try {
    const { SCENES } = await import("./SCENES");
    assert.ok(SCENES.length > 0, "SCENES catalog is populated");
    assert.equal(modelCompileSpy.mock.calls.length, 0, "import SCENES must not invoke compiler.model at module load");
    assert.equal(motionSpy.mock.calls.length, 0, "import SCENES must not invoke compiler.motion at module load");

    // Metadata reads across all scenes do not trigger any compiler run.
    const ids = SCENES.map((scene) => scene.id);
    const casts = SCENES.map((scene) => scene.cast.map((member) => member.subject));
    assert.ok(ids.includes("breakaway"));
    assert.ok(ids.includes("wheel-service"));
    assert.ok(ids.includes("van-and-pickup"));
    assert.ok(ids.includes("diving"));
    assert.equal(casts.length, SCENES.length);
    assert.equal(modelCompileSpy.mock.calls.length, 0, "reading scene metadata must not invoke compiler.model");
    assert.equal(motionSpy.mock.calls.length, 0, "reading scene metadata must not invoke compiler.motion");

    // When breakaway has not yet been realized by an earlier file in a shared worker,
    // verify its first composition read triggers compiler.model once and caches.
    const breakaway = SCENES.find((scene) => scene.id === "breakaway")!;
    const unrealized = typeof Object.getOwnPropertyDescriptor(breakaway, "composition")?.get === "function";
    const first = breakaway.composition;
    assert.ok(first !== null && first.entityMotion !== undefined);
    if (unrealized) {
      assert.ok(modelCompileSpy.mock.calls.length > 0, "realizing breakaway uses compiler.model");
    }
    const callsAfterFirst = modelCompileSpy.mock.calls.length;
    const second = breakaway.composition;
    assert.strictEqual(second, first, "subsequent reads return the realized plain property");
    assert.equal(modelCompileSpy.mock.calls.length, callsAfterFirst, "subsequent reads do not recompile");
  } finally {
    modelCompileSpy.mockRestore();
    motionSpy.mockRestore();
  }
});
