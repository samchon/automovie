import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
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
      (compiler, about) => {
        ++builds;
        const table = ArchetypeRegistry.build(
          "createTable",
          { kind: "dining", width: 1.2, depth: 0.8, height: 0.75, mass: 24 },
          1,
          compiler,
        );
        return SceneBuild.scene(
          about,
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

test("importing SCENES and reading what every scene says of itself runs no compiler", async (): Promise<void> => {
  const modelCompileSpy = vi.spyOn(AutoMovieCompiler.prototype, "model", "get");
  const motionSpy = vi.spyOn(AutoMovieCompiler.prototype, "motion", "get");
  try {
    const { SCENES } = await import("./SCENES");
    assert.ok(SCENES.length > 0, "SCENES catalog is populated");
    assert.equal(modelCompileSpy.mock.calls.length, 0, "import SCENES must not invoke compiler.model at module load");
    assert.equal(motionSpy.mock.calls.length, 0, "import SCENES must not invoke compiler.motion at module load");

    for (const { id, title, summary, setting, cast, camera, needs } of SCENES) {
      assert.ok(title && summary && setting && camera.view, `${id} describes itself`);
      assert.ok(Array.isArray(cast) && Array.isArray(needs));
    }
    assert.equal(new Set(SCENES.map(({ id }) => id)).size, SCENES.length, "each scene has an id of its own");
    assert.equal(modelCompileSpy.mock.calls.length, 0, "reading scene metadata must not invoke compiler.model");
    assert.equal(motionSpy.mock.calls.length, 0, "reading scene metadata must not invoke compiler.motion");
  } finally {
    modelCompileSpy.mockRestore();
    motionSpy.mockRestore();
  }
});

test("every scene that a file of the catalogue exports is listed", async (): Promise<void> => {
  const { SCENES } = await import("./SCENES");
  const listed: ReadonlySet<unknown> = new Set(SCENES);
  const files: string[] = fs.readdirSync(path.join(__dirname, "data"))
    .filter((name) => /^(GALLERY_|SCENES?_)[A-Z_]+\.ts$/.test(name))
    .map((name) => path.basename(name, ".ts"));
  assert.ok(files.length > 0);
  for (const file of files) {
    const exported: Record<string, unknown> = await import(`./data/${file}.ts`);
    for (const [name, value] of Object.entries(exported))
      for (const scene of Array.isArray(value) ? value : [value])
        if (isScene(scene)) assert.ok(listed.has(scene), `${file} exports ${name}, which SCENES does not list`);
  }
});

function isScene(value: unknown): boolean {
  return typeof value === "object" && value !== null && "takes" in value && "needs" in value && "camera" in value;
}
