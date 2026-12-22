import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerStorage as Storage } from "./index";
import { box } from "./internal/test/box";
import { program } from "./internal/test/program";

function performance(): IAutoMovieMotionPerformance {
  const signal = program("signal");
  const { location } = signal;
  return {
    type: "performance", id: "scene", location,
    performers: [{
      id: "box", location,
      source: { type: "spawn", subject: box(), frame: {
        position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } },
      actions: [{
        id: "call", location, bindings: [],
        program: {
          ...signal, parameters: [{ type: "seconds", name: "t", clock: "film", default: 1 }],
          commands: [{ type: "emit", id: "event", location, name: "tick", instant: "t" }],
          outputs: ["event"],
        },
      }],
    }],
  };
}

test("a separate session replays JSON recordings from cold and restored archives and rejects a changed frame", async (): Promise<void> => {
  const files = new Map<string, Storage.IStored>();
  const storage: Storage = {
    async read(address) { return files.get(address) ?? null; },
    async store({ address, bytes }) {
      files.set(address, { generation: "1", bytes, size: bytes.length });
      return true;
    },
  };
  for (const expected of ["rebuilt", "restored"]) {
    const host = new AutoMovieCompiler({
      identity: () => ({
        compilerDigest: "sdk", productionDigest: "source", runtime: "node", platform: "win32", architecture: "x64",
      }),
    });
    const reader = new AutoMovieCompiler();
    try {
      const writer = host.open("track.ts");
      const source = performance();
      assert.ok(writer.replace([source]).success);
      assert.ok(reader.replace([performance()]).success);
      const receipt = await writer.archive({ target: "performance", id: source.id }, storage);
      assert.equal(receipt.value?.type, expected);
      const recorded = writer.motion.query.record(source.id, [{ numerator: 4, denominator: 1 }]);
      if (!recorded.success) assert.fail(JSON.stringify(recorded.errors));
      const transferred: Motion.IDecoded = JSON.parse(JSON.stringify(recorded.value.decoded[0]));
      const replay = reader.motion.query.replay(source.id, transferred);
      if (!replay.success) assert.fail(JSON.stringify(replay.errors));
      for (const filmSecond of [1, 0, 0.5, 0]) {
        const sample = replay.value.read({ filmSecond });
        assert.ok(sample.success);
        assert.equal(sample.value.performers[0]!.root.position.x, 1);
      }
      transferred.tracks[0]!.frames[2]!.position.x += Number.EPSILON;
      const altered = reader.motion.query.replay(source.id, transferred);
      assert.ok(!altered.success);
      assert.equal(altered.errors[0]!.kind, "reference");
      assert.equal(altered.errors[0]!.termination, "invalidInput");
      assert.equal(altered.errors[0]!.witness?.task, "source.payload");

      // Canonical binary round-trip preserves exact recording data and passes replay.
      const encoded = AutoMovieCompiler.encode(recorded.value.decoded[0]);
      const binaryDecoded = AutoMovieCompiler.decode(encoded) as Motion.IDecoded;
      const binaryReplay = reader.motion.query.replay(source.id, binaryDecoded);
      assert.ok(binaryReplay.success);

      // Editing the bound performance invalidates replay provenance cleanly with a witness.
      const moved = performance();
      (moved.performers[0]!.source as Extract<typeof moved.performers[number]["source"], { type: "spawn" }>).frame.position.x = 2;
      assert.ok(reader.replace([moved]).success);
      const stale = reader.motion.query.replay(source.id, binaryDecoded);
      assert.ok(!stale.success);
      assert.equal(stale.errors[0]!.kind, "reference");
      assert.equal(stale.errors[0]!.witness?.task, "source.provenance");
    } finally {
      host.close();
      reader.close();
    }
  }
});

test("replaying an immediate inline-source recording preserves declaration provenance", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const source = performance();
    const recorded = compiler.motion.query.record(
      source,
      [{ numerator: 4, denominator: 1 }],
      { keypoints: ["box"] },
    );
    if (!recorded.success) assert.fail(JSON.stringify(recorded.errors));
    const replay = compiler.motion.query.replay(recorded.value, recorded.value.decoded[0]!);
    if (!replay.success) assert.fail(JSON.stringify(replay.errors));
    const sample = replay.value.read({ filmSecond: 0.5 });
    assert.ok(sample.success);
    assert.equal(sample.value.performers[0]!.root.position.x, 1);
  } finally {
    compiler.close();
  }
});
