import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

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

    // Reading a lazy scene's composition realizes it once and caches plain own data properties.
    const breakaway = SCENES.find((scene) => scene.id === "breakaway")!;
    const first = breakaway.composition;
    assert.ok(first !== null && first.entityMotion !== undefined);
    assert.ok(modelCompileSpy.mock.calls.length > 0, "realizing breakaway uses compiler.model");
    const callsAfterFirst = modelCompileSpy.mock.calls.length;
    const second = breakaway.composition;
    assert.strictEqual(second, first, "subsequent reads return the realized plain property");
    assert.equal(modelCompileSpy.mock.calls.length, callsAfterFirst, "subsequent reads do not recompile");
  } finally {
    modelCompileSpy.mockRestore();
    motionSpy.mockRestore();
  }
});
