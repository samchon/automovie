import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { createDatabase } from "../records/createDatabase";
import { box } from "../test/box";
import { createStorage } from "../test/createStorage";
import { cubeModel } from "../test/saloonRooms";
import { stillFilm } from "../test/stillFilm";

function findingsOf(result: {
  readonly success: boolean;
  readonly warnings?: readonly unknown[];
}): { readonly errors: readonly unknown[]; readonly warnings: readonly unknown[] } {
  return {
    errors: result.success ? [] : (result as { readonly errors: readonly unknown[] }).errors,
    warnings: result.warnings ?? [],
  };
}

test("a production change replaces the generation and aborts its jobs while an edit aborts only its own", () => {
  let productionDigest = "one";
  const db = createDatabase({
    identity: () => ({
      compilerDigest: "bundle", productionDigest,
      runtime: "node", platform: "win32", architecture: "x64",
    }),
  });
  try {
    assert.ok(db.submit("", [box()]).success);
    const first = db.snapshot("")!;
    const productionJob = new AbortController();
    first.jobs = productionJob;
    productionDigest = "two";
    const second = db.snapshot("")!;
    assert.equal(second, first);
    assert.equal(productionJob.signal.aborted, true);
    assert.equal(second.production?.digest, "two");
    const editJob = new AbortController();
    second.jobs = editJob;
    assert.ok(db.submit("", { update: [box(2)] }).success);
    assert.equal(editJob.signal.aborted, true);
    const edited = db.snapshot("")!;
    assert.notEqual(edited, second);
    assert.equal(edited.production?.digest, "two");
    const retained = new AbortController();
    edited.jobs = retained;
    assert.ok(db.submit("", { update: [box(2)] }).success);
    assert.equal(retained.signal.aborted, false);
  } finally {
    db.close();
  }
});

test("fresh, edited and undone sessions agree across seeds, names and failed reads", () => {
  const port = (x: number, y: number, z: number): IAutoMoviePartLeaf.IPort => ({
    frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
    accepts: "both",
  });
  const leaf = (
    width: number,
    height: number,
    depth: number,
    kg: number,
    ports: IAutoMoviePartLeaf["ports"],
  ): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "measured", kg },
      color: "#808080",
      roughness: 0.5,
    },
    ports,
  });
  const seeded = (seed: number): IAutoMoviePartModel => ({
    type: "part-model", id: "array",
    root: {
      seed,
      part: {
        type: "assembly", base: "rail",
        uses: {
          rail: { part: leaf(2, 0.1, 0.1, 1, { anchor: port(0, 0, 0) }) },
          posts: {
            draw: {
              family: "post", units: { h: "m" },
              bands: {
                h: {
                  minimum: 0.2, maximum: 1.0, unit: "m",
                  source: { type: "estimate", reason: "test fixture" },
                },
              },
            },
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.05, height: { dimension: "h" }, depth: 0.05 },
                weight: { type: "density", kgPerM3: 500 },
              },
              ports: {
                top: {
                  frame: { xyz: [0, { dimension: "h" }, 0], xyzw: [0, 0, 0, 1] },
                  accepts: "both",
                },
              },
            },
            copies: ["alpha", "beta"].map((key) => ({
              key,
              frame: { xyz: [key === "alpha" ? -0.5 : 0.5, 0, 0], xyzw: [0, 0, 0, 1] },
            })),
          },
        },
        joins: {},
        ports: {
          alphaTop: { use: "posts", name: "top", key: "alpha" },
          betaTop: { use: "posts", name: "top", key: "beta" },
        },
      },
    },
  });
  const readSeeded = (compiler: AutoMovieCompiler, seed: number) => {
    assert.ok(compiler.parts.replace([seeded(seed)]).success);
    const prepared = compiler.parts.prepare("array", { ports: ["alphaTop", "betaTop"], controls: [] });
    assert.ok(prepared.success && prepared.value !== null);
    try {
      const pose = prepared.value.pose({});
      assert.ok(pose.success);
      return pose;
    } finally {
      prepared.value.close();
    }
  };
  const freshSeeded = (seed: number) => {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    return readSeeded(fresh, seed);
  };
  using live = new AutoMovieCompiler();
  const initial = readSeeded(live, 42);
  assert.deepEqual(initial, freshSeeded(42));
  const alphaY = initial.value!.ports.alphaTop!.xyz[1];
  const betaY = initial.value!.ports.betaTop!.xyz[1];
  assert.notEqual(alphaY, betaY);
  const otherSeed = readSeeded(live, 7);
  assert.deepEqual(otherSeed, freshSeeded(7));
  assert.notDeepEqual(otherSeed, initial);
  assert.deepEqual(readSeeded(live, 42), initial);

  const duplicateModel = (id: string, lineA: number, lineB: number): IAutoMovieModelDeclaration => {
    const base = box();
    const part = base.parts[0]!;
    return {
      ...base, id,
      parts: [
        { ...part, location: { file: "dup.ts", line: lineA, column: 1 } },
        { ...part, location: { file: "dup.ts", line: lineB, column: 1 } },
      ],
    };
  };
  const duplicate = duplicateModel("dup", 2, 5);
  const liveDuplicate = live.replace([duplicate]);
  using freshDuplicate = new AutoMovieCompiler({ capacity: 0 });
  assert.deepEqual(liveDuplicate, freshDuplicate.replace([duplicate]));
  assert.ok(!liveDuplicate.success);
  assert.deepEqual(
    liveDuplicate.errors.map(({ kind, segments, sources }) => [
      kind, segments, sources.map(({ line }) => line),
    ]),
    [["duplicate", [0, "parts", 1, "id"], [2, 5]]],
  );

  const weighted = (kg: number): IAutoMoviePartModel => ({
    type: "part-model", id: "weighted",
    root: { part: leaf(0.2, 0.2, 0.2, kg, {}) },
  });
  const ref = { type: "reference", target: "part-model", id: "weighted" } as const;
  assert.ok(live.parts.replace([weighted(-1)]).success);
  const failed = live.model.product(ref, { type: "properties" });
  using freshFailed = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(freshFailed.parts.replace([weighted(-1)]).success);
  const expectedFailed = freshFailed.model.product(ref, { type: "properties" });
  assert.deepEqual(failed, expectedFailed);
  assert.ok(!failed.success);
  assert.ok(!expectedFailed.success);
  assert.deepEqual(
    failed.errors.map(({ kind, segments }) => [kind, segments]),
    expectedFailed.errors.map(({ kind, segments }) => [kind, segments]),
  );
  assert.ok(live.parts.replace([weighted(2)]).success);
  const repaired = live.model.product(ref, { type: "properties" });
  using freshRepaired = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(freshRepaired.parts.replace([weighted(2)]).success);
  assert.deepEqual(repaired, freshRepaired.model.product(ref, { type: "properties" }));
});

test("evicted sessions retain reader answers while live reads follow edits and fresh controls agree", () => {
  for (const capacity of [0, 1, 1024]) {
    using live = new AutoMovieCompiler({ capacity });
    const prepared = live.parts.prepare("part", { ports: ["middle"], controls: [] });
    assert.ok(!prepared.success);
    assert.ok(live.parts.replace([cubeModel("part", 1)]).success);
    const ready = live.parts.prepare("part", { ports: ["middle"], controls: [] });
    assert.ok(ready.success && ready.value !== null);
    const reader = ready.value;
    try {
      const before = reader.pose({});
      assert.ok(before.success);
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.parts.replace([cubeModel("part", 1)]).success);
      const freshPrepared = fresh.parts.prepare("part", { ports: ["middle"], controls: [] });
      assert.ok(freshPrepared.success && freshPrepared.value !== null);
      assert.deepEqual(before, freshPrepared.value.pose({}));
      freshPrepared.value.close();
      const edited = cubeModel("part", 1);
      const base = edited.root.part!;
      assert.ok(base.type === "leaf");
      const heavier: IAutoMoviePartModel = {
        ...edited,
        root: {
          ...edited.root,
          part: {
            ...base,
            element: {
              ...base.element,
              color: "#123456",
              weight: { type: "measured", kg: 3 },
            },
          },
        },
      };
      assert.ok(live.parts.replace([heavier]).success);
      assert.deepEqual(reader.pose({}), before);
      const liveAfter = live.parts.prepare("part", { ports: ["middle"], controls: [] });
      assert.ok(liveAfter.success && liveAfter.value !== null);
      const livePose = liveAfter.value.pose({});
      liveAfter.value.close();
      using freshEdited = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(freshEdited.parts.replace([structuredClone(heavier)]).success);
      const freshEditedPrepared = freshEdited.parts.prepare("part", { ports: ["middle"], controls: [] });
      assert.ok(freshEditedPrepared.success && freshEditedPrepared.value !== null);
      assert.deepEqual(livePose, freshEditedPrepared.value.pose({}));
      freshEditedPrepared.value.close();
      assert.ok(live.parts.replace([cubeModel("part", 1)]).success);
      assert.deepEqual(reader.pose({}), before);
      const pin = live.pin();
      try {
        const pinned = pin.parts.prepare("part", { ports: ["middle"], controls: [] });
        assert.ok(pinned.success && pinned.value !== null);
        const pinPose = pinned.value.pose({});
        assert.ok(pinPose.success);
        assert.ok(live.parts.replace([heavier]).success);
        assert.deepEqual(pinned.value.pose({}), pinPose);
        const pinnedAgain = pin.parts.prepare("part", { ports: ["middle"], controls: [] });
        assert.ok(pinnedAgain.success && pinnedAgain.value !== null);
        assert.deepEqual(pinnedAgain.value.pose({}), pinPose);
        pinnedAgain.value.close();
        pinned.value.close();
        pin.release();
        const released = pin.parts.prepare("part", { ports: ["middle"], controls: [] });
        assert.ok(!released.success);
      } finally {
        pin.release();
      }
      live.close();
      assert.deepEqual(reader.pose({}), before);
    } finally {
      reader.close();
    }
  }
});

test("film readers keep their original answers across edits, undo and close", () => {
  using live = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(live.add(stillFilm(100, 0)).success);
  const prepared = live.film.prepare("film");
  assert.ok(prepared.success && prepared.value !== null);
  const reader = prepared.value;
  const before = reader.frame(10);
  assert.ok(before.success);
  using fresh = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(fresh.add(stillFilm(100, 0)).success);
  const freshPrepared = fresh.film.prepare("film");
  assert.ok(freshPrepared.success && freshPrepared.value !== null);
  assert.deepEqual(before, freshPrepared.value.frame(10));
  assert.ok(live.update(stillFilm(100, 0, 6)).success);
  assert.deepEqual(reader.frame(10), before);
  const liveAfter = live.film.prepare("film");
  assert.ok(liveAfter.success && liveAfter.value !== null);
  using freshEdited = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(freshEdited.add(stillFilm(100, 0, 6)).success);
  const freshEditedPrepared = freshEdited.film.prepare("film");
  assert.ok(freshEditedPrepared.success && freshEditedPrepared.value !== null);
  assert.deepEqual(liveAfter.value.frame(10), freshEditedPrepared.value.frame(10));
  assert.ok(live.update(stillFilm(100, 0)).success);
  assert.deepEqual(reader.frame(10), before);
  live.close();
  assert.deepEqual(reader.frame(10), before);
});

test("restored sessions prove storage hits, rebuild on dependency change and recreate readers", async () => {
  const identity = () => ({
    compilerDigest: "bundle", productionDigest: "p",
    runtime: "node", platform: "win32", architecture: "x64",
  });
  const storage = createStorage();
  const environment = (): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "yard", entries: [{
      type: "place", id: "crate", place: { offset: { x: 5, y: 0, z: 0 } },
      content: { type: "object", model: { part: { type: "reference", target: "part-model", id: "part" } } },
    }],
  });
  const runEnvironment = async (width: number, key: string) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      identity,
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    assert.ok(compiler.replace([cubeModel("part", width), environment()]).success);
    const kept = await compiler.keepResult({
      key: ["environment", "yard", key],
      run: () => compiler.environment.compile("yard"),
    }, storage);
    assert.ok(kept.success && kept.value !== null);
    return { kept, runs };
  };
  const fresh = (width: number) => {
    using compiler = new AutoMovieCompiler({ identity });
    assert.ok(compiler.replace([cubeModel("part", width), environment()]).success);
    return compiler.environment.compile("yard");
  };
  const first = await runEnvironment(1, "one");
  assert.equal(first.kept.value!.type, "rebuilt");
  assert.ok(first.runs.length > 0);
  const freshOne = fresh(1);
  assert.equal(first.kept.success, freshOne.success);
  assert.deepEqual(first.kept.value!.value, freshOne.value);
  assert.deepEqual(findingsOf(first.kept), findingsOf(freshOne));
  const callsBefore = storage.calls.length;
  const restored = await runEnvironment(1, "one");
  assert.equal(restored.kept.value!.type, "restored");
  assert.ok(storage.calls.slice(callsBefore).includes("read"));
  const opaque = new Set(["environment.place", "environment.solids", "environment.elements"]);
  assert.ok(restored.runs.length > 0 && restored.runs.every((name) => opaque.has(name)),
    JSON.stringify(restored.runs));
  assert.ok(restored.runs.length < first.runs.length);
  assert.equal(restored.kept.success, freshOne.success);
  assert.deepEqual(restored.kept.value!.value, freshOne.value);
  assert.deepEqual(findingsOf(restored.kept), findingsOf(freshOne));
  const changed = await runEnvironment(2, "one");
  assert.equal(changed.kept.value!.type, "rebuilt");
  assert.ok(changed.runs.length > 0);
  const freshTwo = fresh(2);
  assert.deepEqual(changed.kept.value!.value, freshTwo.value);
  assert.deepEqual(findingsOf(changed.kept), findingsOf(freshTwo));

  const corruptedStorage = createStorage();
  using corruptSource = new AutoMovieCompiler({ identity });
  assert.ok(corruptSource.replace([cubeModel("part", 1), environment()]).success);
  const firstCorrupt = await corruptSource.keepResult({
    key: ["environment", "yard", "corrupt"],
    run: () => corruptSource.environment.compile("yard"),
  }, corruptedStorage);
  assert.ok(firstCorrupt.success && firstCorrupt.value !== null);
  for (const [address, stored] of corruptedStorage.objects) {
    const bytes = stored.bytes.slice();
    bytes[bytes.length - 1] = bytes[bytes.length - 1]! ^ 0xff;
    corruptedStorage.objects.set(address, { ...stored, bytes });
  }
  using corruptCompiler = new AutoMovieCompiler({ identity });
  assert.ok(corruptCompiler.replace([cubeModel("part", 1), environment()]).success);
  const rebuilt = await corruptCompiler.keepResult({
    key: ["environment", "yard", "corrupt"],
    run: () => corruptCompiler.environment.compile("yard"),
  }, corruptedStorage);
  assert.ok(rebuilt.success && rebuilt.value !== null);
  assert.equal(rebuilt.value.type, "rebuilt");
  assert.deepEqual(rebuilt.value.value, freshOne.value);
  assert.ok((rebuilt.warnings ?? []).some((warning) =>
    warning.kind === "storage" && warning.severity === "warning"));

  const readerStorage = createStorage();
  const request = { ports: ["middle"], controls: [] };
  using readerCompiler = new AutoMovieCompiler({ identity });
  assert.ok(readerCompiler.parts.replace([cubeModel("part", 1)]).success);
  const firstReader = await readerCompiler.keepResult({
    key: ["part-reader", "part"],
    run: () => readerCompiler.parts.prepare("part", request),
  }, readerStorage);
  assert.ok(firstReader.success && firstReader.value !== null);
  assert.equal(firstReader.value.type, "rebuilt");
  const firstPrepared = firstReader.value.value;
  assert.ok(firstPrepared !== null);
  const firstPose = firstPrepared.pose({});
  assert.ok(firstPose.success);
  firstPrepared.close();
  const readerRuns: string[] = [];
  using restoredReaderCompiler = new AutoMovieCompiler({
    identity,
    observe({ type, name }) { if (type === "execute") readerRuns.push(name); },
  });
  assert.ok(restoredReaderCompiler.parts.replace([cubeModel("part", 1)]).success);
  const restoredReader = await restoredReaderCompiler.keepResult({
    key: ["part-reader", "part"],
    run: () => restoredReaderCompiler.parts.prepare("part", request),
  }, readerStorage);
  assert.ok(restoredReader.success && restoredReader.value !== null);
  assert.equal(restoredReader.value.type, "restored");
  assert.equal(readerRuns.length, 0);
  const restoredPrepared = restoredReader.value.value;
  assert.ok(restoredPrepared !== null);
  assert.deepEqual(restoredPrepared.pose({}), firstPose);
  assert.deepEqual(findingsOf(restoredPrepared.pose({})), findingsOf(firstPose));
  restoredPrepared.close();
});
