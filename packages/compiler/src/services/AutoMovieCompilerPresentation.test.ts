import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, AutoMovieCompilerPresentation } from "../index";
import { finding } from "../internal/diagnostics/finding";
import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { shot } from "../internal/test/shot";

test("place only identifies frames of the audited bytes and restores the cut after a change", () => {
  const sha256 = "f".repeat(64);
  const input: AutoMovieCompilerPresentation.IPlaceProps = {
    sha256,
    audit: {
      source: { sha256 },
      expected: { frameCount: 24, frameRate: [24, 1] },
      streams: {
        video: {
          success: true, index: 0, continuous: true,
          start: { ticks: 0, timeBase: [1, 24] },
          end: { ticks: 24, timeBase: [1, 24] },
          observations: [],
        },
      },
    },
    cut: [{
      type: "play", entryId: "p", start: 0, end: 1, activeStart: 0, activeEnd: 1,
      liveFrames: [0, 24], play: { shotId: "slide" },
    }],
    requested: { from: 0.5, to: null },
  };
  const original = AutoMovieCompilerPresentation.place(input);
  assert.ok(original.success);
  assert.equal(original.value.observed?.firstFrame, 12);
  assert.equal(original.value.observed?.endFrame, 13);
  assert.deepEqual(original.value.cut, { success: true, entry: 0, shot: "slide" });
  const changed = AutoMovieCompilerPresentation.place({ ...input, sha256: "a".repeat(64) });
  assert.ok(changed.success && changed.value.observed === null && !changed.value.cut.success);
  const outside = AutoMovieCompilerPresentation.place({ ...input, requested: { from: 1, to: null } });
  assert.ok(!outside.success);
  assert.deepEqual(outside.errors.map(({ kind, segments }) => [kind, segments]), [["presentation", ["requested"]]]);
  assert.deepEqual(AutoMovieCompilerPresentation.place(input), original);
});

test("gaps skips short steps and rewinds and follows a changed and restored frame rate", () => {
  const frames = [0, 1, 3, 8, 2, 3].map((frame) => ({ mediaTime: frame / 24 }));
  const expected = [{ from: 3 / 24, to: 8 / 24, frames: 4 }];
  assert.deepEqual(AutoMovieCompilerPresentation.gaps(frames, 24), expected);
  assert.deepEqual(AutoMovieCompilerPresentation.gaps(frames, 8), []);
  assert.deepEqual(AutoMovieCompilerPresentation.gaps(frames, 24), expected);
});

test("entry reads a layer only on a picture miss and preserves warnings in order", () => {
  using compiler = new AutoMovieCompiler();
  const display = compiler.film.display(shot("slide"));
  assert.ok(display.success);
  const shown = display.value.read(1);
  const alone = display.value.read(0);
  assert.ok(shown.success && alone.success);
  const calls: unknown[] = [];
  const error = finding("presentation", [], [], null, "a picture", "frame", "check the cut");
  const warning = { ...error, severity: "warning" as const };
  let failed = false;
  const production: AutoMovieCompilerPresentation.IEntryProps["production"] = {
    present(second, side) {
      calls.push([second, side]);
      if (failed) return { success: false, errors: [error], value: null };
      return {
        success: true, warnings: [warning],
        value: {
          productionSecond: second, live: null, shown: null,
          picture: { type: "play", entryId: "shown", view: shown.value },
        },
      };
    },
    layerStaged(id, second) {
      calls.push([id, second]);
      return { success: true, warnings: [{ ...warning, reason: "layer" }], value: alone.value.staged };
    },
  };
  const read = (entryId: string) => AutoMovieCompilerPresentation.entry({ production, entryId, second: 1, side: "left" });
  const hit = read("shown");
  assert.ok(hit.success && hit.value === shown.value.staged);
  assert.deepEqual(hit.warnings, [warning]);
  const miss = read("other");
  assert.ok(miss.success && miss.value === alone.value.staged);
  assert.deepEqual(miss.warnings?.map(({ reason }) => reason), ["frame", "layer"]);
  failed = true;
  const refused = read("other");
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors, [error]);
  failed = false;
  assert.deepEqual(read("shown"), hit);
  assert.deepEqual(calls, [[1, "left"], [1, "left"], ["other", 1], [1, "left"], [1, "left"]]);
});

test("bodies skips absent link tables and joint-only buffers and restores named frames", () => {
  const { motion } = SLIDING_COMPILATION;
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(prepared.success);
  const sample = prepared.value.read({ second: 1 });
  const state = sample.bodies[0]!;
  assert.ok(state.type === "present");
  const body = motion.bodies[0]!;
  let reads = 0;
  const absent = {
    ...body, id: "missing",
    rig: {
      ...body.rig,
      get links() { ++reads; return body.rig.links; },
      get coordinates() { ++reads; return body.rig.coordinates; },
    },
  };
  const joint = {
    ...body,
    rig: {
      ...body.rig,
      rig: { ...body.rig.rig, loose: [{ type: "joints" as const, id: "chain", joints: ["block"] }] },
    },
  };
  const loose: Float32Array[] = [];
  Object.defineProperty(loose, 0, { get() { ++reads; return new Float32Array(3); } });
  const read = () => AutoMovieCompilerPresentation.bodies({
    motion: { ...motion, bodies: [absent, joint] },
    sample: { ...sample, bodies: [{ type: "absent" }, { ...state, loose }] },
  });
  const first = read();
  assert.equal(first.missing, null);
  assert.deepEqual(first.block?.loose, {});
  assert.equal(first.block?.links.block?.position.x, 0.5);
  const changed = AutoMovieCompilerPresentation.bodies({ motion, sample: prepared.value.read({ second: 0 }) });
  assert.equal(changed.block?.links.block?.position.x, 0);
  assert.deepEqual(read(), first);
  assert.equal(reads, 0);
});
