import { nclose } from "@automovie/config";
import type {
  IAutoMovieDeclaration,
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
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

function findingsOf(result: {
  readonly success: boolean;
  readonly errors?: readonly unknown[];
  readonly warnings?: readonly unknown[];
}): { readonly errors?: readonly unknown[]; readonly warnings?: readonly unknown[] } {
  return {
    ...(result.success ? {} : { errors: result.errors }),
    ...(result.warnings !== undefined && { warnings: result.warnings }),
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

test("a production change during live work reports stale publication and releases retained records", async () => {
  let productionDigest = "one";
  const storage = createStorage();
  const session = createSession({
    capacity: 0,
    identity: () => ({
      compilerDigest: "bundle", productionDigest,
      runtime: "node", platform: "win32", architecture: "x64",
    }),
    observe(event) {
      if (event.type === "execute" && event.name === "partModel.compile") productionDigest = "two";
    },
  }, productionServices);
  try {
    assert.ok(session.database.submit("", [cubeModel("part", 1)]).success);
    const view = session.open("");
    const kept = await session.keep("", {
      key: "live-production",
      run: () => view.model.product({ target: "part-model", id: "part" }, { type: "properties" }),
    }, storage, { closed: false });
    assert.ok(!kept.success);
    assert.equal(kept.value, null);
    assert.ok(kept.errors.some((finding) => finding.kind === "stale"), JSON.stringify(kept.errors));
    assert.equal(storage.objects.size, 0);
    assert.ok(!storage.calls.includes("store"));
    assert.equal(session.database.store.records.size, 0);
    assert.equal(session.database.store.bytes, 0);
  } finally {
    session.database.close();
  }
});

test("seeded histories restore, change dependency, retain readers and undo", async () => {
  const identity = () => ({
    compilerDigest: "bundle", productionDigest: "seeded",
    runtime: "node", platform: "win32", architecture: "x64",
  });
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
  const request = { ports: ["alphaTop", "betaTop"], controls: [] } as const;
  const freshSeeded = (seed: number) => {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.parts.replace([seeded(seed)]).success);
    const prepared = fresh.parts.prepare("array", request);
    assert.ok(prepared.success && prepared.value !== null);
    try {
      const pose = prepared.value.pose({});
      assert.ok(pose.success);
      return pose;
    } finally {
      prepared.value.close();
    }
  };
  const storage = createStorage();
  using live = new AutoMovieCompiler({ identity });
  assert.ok(live.parts.replace([seeded(42)]).success);
  const initial = freshSeeded(42);
  const firstPrepared = live.parts.prepare("array", request);
  assert.ok(firstPrepared.success && firstPrepared.value !== null);
  const seedReader = firstPrepared.value;
  assert.deepEqual(seedReader.pose({}), initial);
  const firstKept = await live.keepResult({
    key: ["part", "array"],
    run: () => live.parts.prepare("array", request),
  }, storage);
  assert.ok(firstKept.success && firstKept.value !== null);
  assert.equal(firstKept.value.type, "rebuilt");
  const firstKeptPrepared = firstKept.value.value;
  assert.ok(firstKeptPrepared !== null);
  assert.deepEqual(firstKeptPrepared.pose({}), initial);
  assert.deepEqual(findingsOf(firstKeptPrepared.pose({})), findingsOf(initial));
  firstKeptPrepared.close();

  const restoreCalls = storage.calls.length;
  using restored = new AutoMovieCompiler({ identity });
  assert.ok(restored.parts.replace([seeded(42)]).success);
  const kept = await restored.keepResult({
    key: ["part", "array"],
    run: () => restored.parts.prepare("array", request),
  }, storage);
  assert.ok(kept.success && kept.value !== null);
  assert.equal(kept.value.type, "restored");
  const restoreTrace = storage.calls.slice(restoreCalls);
  assert.ok(restoreTrace.includes("read"));
  assert.ok(!restoreTrace.includes("store"));
  const restoredReader = kept.value.value;
  assert.ok(restoredReader !== null);
  assert.deepEqual(restoredReader.pose({}), initial);
  assert.deepEqual(findingsOf(restoredReader.pose({})), findingsOf(initial));

  assert.ok(restored.parts.replace([seeded(7)]).success);
  const other = freshSeeded(7);
  assert.notDeepEqual(other, initial);
  const liveOther = restored.parts.prepare("array", request);
  assert.ok(liveOther.success && liveOther.value !== null);
  assert.deepEqual(liveOther.value.pose({}), other);
  assert.deepEqual(seedReader.pose({}), initial);
  assert.deepEqual(restoredReader.pose({}), initial);

  const rebuildCalls = storage.calls.length;
  const rebuilt = await restored.keepResult({
    key: ["part", "array"],
    run: () => restored.parts.prepare("array", request),
  }, storage);
  assert.ok(rebuilt.success && rebuilt.value !== null);
  assert.equal(rebuilt.value.type, "rebuilt");
  const rebuiltReader = rebuilt.value.value;
  assert.ok(rebuiltReader !== null);
  assert.deepEqual(rebuiltReader.pose({}), other);
  assert.deepEqual(findingsOf(rebuiltReader.pose({})), findingsOf(other));
  assert.ok(storage.calls.slice(rebuildCalls).includes("store"));
  assert.deepEqual(seedReader.pose({}), initial);
  rebuiltReader.close();
  restoredReader.close();
  liveOther.value.close();

  assert.ok(restored.parts.replace([seeded(42)]).success);
  const undone = restored.parts.prepare("array", request);
  assert.ok(undone.success && undone.value !== null);
  assert.deepEqual(undone.value.pose({}), initial);
  undone.value.close();
  assert.deepEqual(seedReader.pose({}), initial);
  seedReader.close();
  const staleSeed = seedReader.pose({});
  assert.ok(!staleSeed.success && staleSeed.errors.some((finding) => finding.kind === "stale"));
});

test("named histories replay refusals, supply a missing reference, rename, recover and restore ordered findings", async () => {
  const identity = () => ({
    compilerDigest: "bundle", productionDigest: "named",
    runtime: "node", platform: "win32", architecture: "x64",
  });
  const storage = createStorage();
  const yard = (refId: string): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "yard", entries: [
      {
        type: "place", id: "crate", place: { offset: { x: 5, y: 0, z: 0 } },
        content: { type: "object", model: { part: { type: "reference", target: "part-model", id: refId } } },
      },
      {
        type: "place", id: "house", place: { offset: { x: 8, y: 0, z: 0 } },
        content: {
          type: "building", wallThickness: 0.15, slabThickness: 0.1,
          finish: { color: "#887766", material: "wood" },
          levels: [{
            id: "floor", height: 3,
            rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }],
          }],
        },
      },
    ],
  });
  const compileFresh = (declarations: readonly IAutoMovieDeclaration[]) => {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.replace(declarations).success);
    const result = fresh.environment.compile("yard");
    assert.ok(result.value !== null);
    return {
      result,
      shown: fresh.environment.display(result.value),
      world: fresh.environment.collisionWorld(result.value),
      anchors: fresh.environment.anchors(result.value),
    };
  };
  const assertFresh = (
    compiler: AutoMovieCompiler,
    result: ReturnType<AutoMovieCompiler["environment"]["compile"]>,
    fresh: ReturnType<typeof compileFresh>,
  ) => {
    assert.ok(result.value !== null);
    assert.deepEqual(result, fresh.result);
    assert.deepEqual(findingsOf(result), findingsOf(fresh.result));
    assert.deepEqual(compiler.environment.display(result.value), fresh.shown);
    assert.deepEqual(compiler.environment.collisionWorld(result.value), fresh.world);
    assert.deepEqual(compiler.environment.anchors(result.value), fresh.anchors);
  };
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
  using compiler = new AutoMovieCompiler({ identity });
  const initialDecls: readonly IAutoMovieDeclaration[] = [cubeModel("part", 1), yard("part")];
  assert.ok(compiler.replace(initialDecls).success);
  const initial = compiler.environment.compile("yard");
  assert.ok(initial.success);
  const freshInitial = compileFresh([cubeModel("part", 1), yard("part")]);
  assertFresh(compiler, initial, freshInitial);

  const missingDecls: readonly IAutoMovieDeclaration[] = [cubeModel("part", 1), yard("missing")];
  assert.ok(compiler.replace(missingDecls).success);
  const missing = compiler.environment.compile("yard");
  assert.ok(!missing.success && missing.errors.length > 0);
  const freshMissing = compileFresh([cubeModel("part", 1), yard("missing")]);
  assertFresh(compiler, missing, freshMissing);
  assert.ok(missing.errors.length + (missing.warnings?.length ?? 0) > 0);
  assert.ok(compiler.replace(missingDecls).success);
  assert.deepEqual(compiler.environment.compile("yard"), missing);

  const recoveredDecls: readonly IAutoMovieDeclaration[] = [cubeModel("part", 1), yard("part")];
  assert.ok(compiler.replace(recoveredDecls).success);
  const recovered = compiler.environment.compile("yard");
  assert.ok(recovered.success);
  const freshRecovered = compileFresh(recoveredDecls);
  assertFresh(compiler, recovered, freshRecovered);
  const renamedDecls: readonly IAutoMovieDeclaration[] = [cubeModel("renamed", 1), yard("renamed")];
  assert.ok(compiler.replace(renamedDecls).success);
  const renamed = compiler.environment.compile("yard");
  assert.ok(renamed.success);
  const freshRenamed = compileFresh(renamedDecls);
  assertFresh(compiler, renamed, freshRenamed);
  assert.ok(compiler.replace(recoveredDecls).success);
  const undone = compiler.environment.compile("yard");
  assert.deepEqual(undone, recovered);
  assertFresh(compiler, undone, freshRecovered);

  const duplicate = duplicateModel("dup", 2, 5);
  const duplicateResult = compiler.replace([duplicate]);
  using freshDuplicate = new AutoMovieCompiler({ capacity: 0 });
  assert.deepEqual(duplicateResult, freshDuplicate.replace([duplicate]));
  assert.ok(!duplicateResult.success);
  assert.deepEqual(
    duplicateResult.errors.map(({ kind, segments, sources }) => [
      kind, segments, sources.map(({ line }) => line),
    ]),
    [["duplicate", [0, "parts", 1, "id"], [2, 5]]],
  );
  assert.ok(compiler.replace(initialDecls).success);
  const afterDuplicate = compiler.environment.compile("yard");
  assert.deepEqual(afterDuplicate, initial);
  assertFresh(compiler, afterDuplicate, freshInitial);

  const retainedPrepared = compiler.parts.prepare("part", { ports: ["side"], controls: [] });
  assert.ok(retainedPrepared.success && retainedPrepared.value !== null);
  const retainedReader = retainedPrepared.value;
  const retainedPose = retainedReader.pose({});
  assert.ok(retainedPose.success);
  assert.ok(nclose(retainedPose.value.ports.side!.xyz[2], -0.5, 1e-12));

  assert.ok(compiler.replace(missingDecls).success);
  const missingAgain = compiler.environment.compile("yard");
  assert.deepEqual(missingAgain, missing);
  const firstCalls = storage.calls.length;
  using source = new AutoMovieCompiler({ identity });
  assert.ok(source.replace(missingDecls).success);
  const stored = await source.keepResult({
    key: ["environment", "yard", "history"],
    run: () => source.environment.compile("yard"),
  }, storage);
  assert.ok(stored.value !== null);
  assert.equal(stored.value.type, "rebuilt");
  assert.equal(stored.success, missing.success);
  assert.ok(missing.value !== null);
  assert.deepEqual(stored.value.value, missing.value);
  assert.deepEqual(findingsOf(stored), findingsOf(missing));
  assert.deepEqual(source.environment.display(stored.value.value), freshMissing.shown);
  assert.deepEqual(source.environment.collisionWorld(stored.value.value), freshMissing.world);
  assert.deepEqual(source.environment.anchors(stored.value.value), freshMissing.anchors);
  assert.ok(storage.calls.slice(firstCalls).includes("store"));

  const restoreCalls = storage.calls.length;
  using restored = new AutoMovieCompiler({ identity });
  assert.ok(restored.replace(missingDecls).success);
  const kept = await restored.keepResult({
    key: ["environment", "yard", "history"],
    run: () => restored.environment.compile("yard"),
  }, storage);
  assert.ok(kept.value !== null);
  assert.equal(kept.value.type, "restored");
  assert.equal(kept.success, missing.success);
  assert.deepEqual(kept.value.value, missing.value);
  assert.deepEqual(findingsOf(kept), findingsOf(missing));
  assert.deepEqual(restored.environment.display(kept.value.value), freshMissing.shown);
  assert.deepEqual(restored.environment.collisionWorld(kept.value.value), freshMissing.world);
  assert.deepEqual(restored.environment.anchors(kept.value.value), freshMissing.anchors);
  const restoreTrace = storage.calls.slice(restoreCalls);
  assert.ok(restoreTrace.includes("read"));
  assert.ok(!restoreTrace.includes("store"));
  assert.deepEqual(retainedReader.pose({}), retainedPose);

  assert.ok(restored.replace(recoveredDecls).success);
  const restoredRecovered = restored.environment.compile("yard");
  assert.ok(restoredRecovered.success);
  assertFresh(restored, restoredRecovered, freshRecovered);
  assert.deepEqual(retainedReader.pose({}), retainedPose);
  const rebuildCalls = storage.calls.length;
  const rebuilt = await restored.keepResult({
    key: ["environment", "yard", "history"],
    run: () => restored.environment.compile("yard"),
  }, storage);
  assert.ok(rebuilt.value !== null);
  assert.equal(rebuilt.value.type, "rebuilt");
  assert.deepEqual(rebuilt.value.value, recovered.value);
  assert.deepEqual(findingsOf(rebuilt), findingsOf(recovered));
  assert.deepEqual(restored.environment.display(rebuilt.value.value), freshRecovered.shown);
  assert.deepEqual(restored.environment.collisionWorld(rebuilt.value.value), freshRecovered.world);
  assert.deepEqual(restored.environment.anchors(rebuilt.value.value), freshRecovered.anchors);
  assert.ok(storage.calls.slice(rebuildCalls).includes("store"));
  retainedReader.close();
  const staleRetained = retainedReader.pose({});
  assert.ok(!staleRetained.success && staleRetained.errors.some((finding) => finding.kind === "stale"));
});

test("evicted sessions retain reader answers while live reads follow size edits and fresh controls agree", () => {
  const sideOf = (size: number): number => -size / 2;
  const freshPose = (size: number) => {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.parts.replace([cubeModel("part", size)]).success);
    const prepared = fresh.parts.prepare("part", { ports: ["side"], controls: [] });
    assert.ok(prepared.success && prepared.value !== null);
    try {
      return prepared.value.pose({});
    } finally {
      prepared.value.close();
    }
  };
  for (const capacity of [0, 1, 1024]) {
    using live = new AutoMovieCompiler({ capacity });
    assert.ok(live.parts.replace([cubeModel("part", 1)]).success);
    const ready = live.parts.prepare("part", { ports: ["side"], controls: [] });
    assert.ok(ready.success && ready.value !== null);
    const reader = ready.value;
    try {
      const before = reader.pose({});
      assert.ok(before.success);
      assert.ok(nclose(before.value.ports.side!.xyz[2], sideOf(1), 1e-12));
      assert.deepEqual(before, freshPose(1));
      assert.ok(live.parts.replace([cubeModel("part", 3)]).success);
      const liveAfter = live.parts.prepare("part", { ports: ["side"], controls: [] });
      assert.ok(liveAfter.success && liveAfter.value !== null);
      const after = liveAfter.value.pose({});
      assert.ok(after.success);
      assert.ok(nclose(after.value.ports.side!.xyz[2], sideOf(3), 1e-12));
      assert.notDeepEqual(after, before);
      assert.deepEqual(after, freshPose(3));
      assert.deepEqual(findingsOf(after), findingsOf(freshPose(3)));
      liveAfter.value.close();
      assert.deepEqual(reader.pose({}), before);

      const pin = live.pin();
      try {
        const pinned = pin.parts.prepare("part", { ports: ["side"], controls: [] });
        assert.ok(pinned.success && pinned.value !== null);
        const pinPose = pinned.value.pose({});
        assert.ok(pinPose.success);
        assert.ok(nclose(pinPose.value.ports.side!.xyz[2], sideOf(3), 1e-12));
        assert.ok(live.parts.replace([cubeModel("part", 1)]).success);
        const undoReader = live.parts.prepare("part", { ports: ["side"], controls: [] });
        assert.ok(undoReader.success && undoReader.value !== null);
        const undone = undoReader.value.pose({});
        assert.ok(undone.success);
        assert.deepEqual(undone, before);
        assert.deepEqual(undone, freshPose(1));
        assert.deepEqual(pinned.value.pose({}), pinPose);
        const pinnedAgain = pin.parts.prepare("part", { ports: ["side"], controls: [] });
        assert.ok(pinnedAgain.success && pinnedAgain.value !== null);
        assert.deepEqual(pinnedAgain.value.pose({}), pinPose);
        pinnedAgain.value.close();
        pinned.value.close();
        pin.release();
        const released = pin.parts.prepare("part", { ports: ["side"], controls: [] });
        assert.ok(!released.success);
        assert.ok(released.errors.some((finding) => finding.kind === "stale"));
        undoReader.value.close();
      } finally {
        pin.release();
      }
      live.close();
      assert.deepEqual(reader.pose({}), before);
      const closedRead = live.parts.prepare("part", { ports: ["side"], controls: [] });
      assert.ok(!closedRead.success);
      assert.ok(closedRead.errors.some((finding) => finding.kind === "stale"));
    } finally {
      reader.close();
    }
    const stale = reader.pose({});
    assert.ok(!stale.success && stale.errors.some((finding) => finding.kind === "stale"));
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
  const changedFrame = liveAfter.value.frame(10);
  assert.ok(changedFrame.success);
  assert.notDeepEqual(changedFrame.value, before.value);
  using freshEdited = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(freshEdited.add(stillFilm(100, 0, 6)).success);
  const freshEditedPrepared = freshEdited.film.prepare("film");
  assert.ok(freshEditedPrepared.success && freshEditedPrepared.value !== null);
  assert.deepEqual(changedFrame, freshEditedPrepared.value.frame(10));
  assert.deepEqual(findingsOf(changedFrame), findingsOf(freshEditedPrepared.value.frame(10)));
  assert.ok(live.update(stillFilm(100, 0)).success);
  assert.deepEqual(reader.frame(10), before);
  const liveUndo = live.film.prepare("film");
  assert.ok(liveUndo.success && liveUndo.value !== null);
  assert.deepEqual(liveUndo.value.frame(10), before);
  using freshUndo = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(freshUndo.add(stillFilm(100, 0)).success);
  const freshUndoPrepared = freshUndo.film.prepare("film");
  assert.ok(freshUndoPrepared.success && freshUndoPrepared.value !== null);
  assert.deepEqual(liveUndo.value.frame(10), freshUndoPrepared.value.frame(10));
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
  const restoreTrace = storage.calls.slice(callsBefore);
  assert.ok(restoreTrace.includes("read"));
  assert.ok(!restoreTrace.includes("store"));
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
  const readerRestoreCalls = readerStorage.calls.length;
  const restoredReader = await restoredReaderCompiler.keepResult({
    key: ["part-reader", "part"],
    run: () => restoredReaderCompiler.parts.prepare("part", request),
  }, readerStorage);
  assert.ok(restoredReader.success && restoredReader.value !== null);
  assert.equal(restoredReader.value.type, "restored");
  assert.ok(readerStorage.calls.slice(readerRestoreCalls).includes("read"));
  assert.equal(readerRuns.length, 0);
  const restoredPrepared = restoredReader.value.value;
  assert.ok(restoredPrepared !== null);
  assert.deepEqual(restoredPrepared.pose({}), firstPose);
  assert.deepEqual(findingsOf(restoredPrepared.pose({})), findingsOf(firstPose));
  restoredPrepared.close();
});
