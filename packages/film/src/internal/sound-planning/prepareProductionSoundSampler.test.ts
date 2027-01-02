import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieProductionReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareProductionSoundSampler } from "./prepareProductionSoundSampler";

test("a sound source reads the staged poses of the bodies that can answer it alone", (): void => {
  const ids: readonly string[] = ["cart", "singer-a", "singer-b"];
  const asked: (readonly string[])[] = [];
  const production = {
    layout: {
      entries: [{ entryId: "shot", type: "play", activeStart: 0, activeEnd: 1 }],
    },
    layerStaged(_entryId: string, _second: number, bodies?: readonly string[]) {
      asked.push([...bodies!]);
      return {
        success: true,
        value: {
          motion: { bodies: ids.map((id) => ({ id })) },
          sample: {
            bodies: ids.map((id, number) =>
              bodies!.includes(id)
                ? {
                    type: "present",
                    frames: Float64Array.of(number, 0, 0, 0, 0, 0, 1),
                    values: Float64Array.of(),
                    loose: [],
                  }
                : { type: "absent" },
            ),
          },
        },
      };
    },
  } as unknown as IAutoMovieProductionReader;
  const sampler = prepareProductionSoundSampler({
    production,
    frameRate: { numerator: 24, denominator: 1 },
    speakers: [
      { speaker: "choir", actor: "singer-a", endFrame: 12 },
      { speaker: "choir", actor: "singer-b", startFrame: 12 },
    ],
  });
  const heard = (path: readonly [string, ...string[]], frame: number) =>
    sampler
      .bodyAt(path, frame)
      ?.candidates.map(({ id, position }) => [id, position.x]) ?? null;

  assert.deepEqual(heard(["choir"], 0), [["singer-a", 1]]);
  assert.deepEqual(heard(["choir"], 12), [["singer-b", 2]]);
  assert.deepEqual(heard(["cart"], 0), [["cart", 0]]);
  // A path that names no speaker and no single body reads nothing.
  assert.equal(heard(["stage", "cart"], 0), null);
  assert.deepEqual(asked, [["singer-a"], ["singer-b"], ["cart"]]);
  // The same bodies at the same frame are kept.
  assert.deepEqual(heard(["choir"], 0), [["singer-a", 1]]);
  assert.equal(asked.length, 3);
});

test("indexes timed speaker bindings by exact identity without rescanning speakers per frame", (): void => {
  const ids: readonly string[] = ["a", "b", "choir"];
  const asked: (readonly string[])[] = [];
  const production = {
    layout: {
      entries: [{ entryId: "shot", type: "play", activeStart: 0, activeEnd: 2 }],
    },
    layerStaged(_entryId: string, _second: number, bodies?: readonly string[]) {
      asked.push([...bodies!]);
      return {
        success: true,
        value: {
          motion: { bodies: ids.map((id) => ({ id })) },
          sample: {
            bodies: ids.map((id, number) =>
              bodies!.includes(id)
                ? {
                    type: "present",
                    frames: Float64Array.of(number, 0, 0, 0, 0, 0, 1),
                    values: Float64Array.of(),
                    loose: [],
                  }
                : { type: "absent" },
            ),
          },
        },
      };
    },
  } as unknown as IAutoMovieProductionReader;
  let speakerReads: number = 0;
  const counted = (
    binding: IAutoMovieDialogueSpeakerBinding,
  ): IAutoMovieDialogueSpeakerBinding => {
    const copy = { ...binding };
    Object.defineProperty(copy, "speaker", {
      enumerable: true,
      get: (): string => {
        ++speakerReads;
        return binding.speaker;
      },
    });
    return copy;
  };
  const bindings = [
    counted({ speaker: "choir", actor: "a", endFrame: 12 }),
    counted({ speaker: "choir", actor: "b", startFrame: 12, endFrame: 24 }),
    counted({ speaker: "choir", actor: "a", startFrame: 24 }),
    counted({ speaker: "pair", actor: "b" }),
    counted({ speaker: "pair", actor: "a" }),
    counted({ speaker: "pair", actor: "a" }),
    counted({ speaker: JSON.stringify(["stage", "choir"]), actor: "a" }),
    counted({ speaker: "plain", actor: "b" }),
  ];
  const sampler = prepareProductionSoundSampler({
    production,
    frameRate: { numerator: 24, denominator: 1 },
    speakers: bindings,
  });
  const setupReads: number = speakerReads;
  assert.ok(setupReads > 0 && setupReads <= 2 * bindings.length);
  const heard = (path: readonly [string, ...string[]], frame: number) =>
    sampler
      .bodyAt(path, frame)
      ?.candidates.map(({ id, position }) => [id, position.x]) ?? null;

  // Timed boundaries: endFrame is exclusive and startFrame inclusive.
  assert.deepEqual(heard(["choir"], 11), [["a", 0]]);
  assert.deepEqual(heard(["choir"], 12), [["b", 1]]);
  assert.deepEqual(heard(["choir"], 23), [["b", 1]]);
  assert.deepEqual(heard(["choir"], 24), [["a", 0]]);
  // Authored order is kept and duplicate actors are emitted once.
  assert.deepEqual(heard(["pair"], 0), [["b", 1], ["a", 0]]);
  // Multi-segment paths match only the canonical tuple key, never a leaf speaker.
  assert.deepEqual(heard(["stage", "choir"], 0), [["a", 0]]);
  assert.equal(heard(["choir"], 0)?.length, 1);
  assert.equal(heard(["missing"], 0), null);
  assert.equal(heard(["stage", "plain"], 0), null);
  // Only the bodies that can answer each frame were read, and repeated frames are cached.
  assert.deepEqual(asked.slice(0, 4), [["a"], ["b"], ["b"], ["a"]]);
  assert.deepEqual(asked[4], ["b", "a"]);
  const pair = heard(["pair"], 0);
  assert.deepEqual(pair, [["b", 1], ["a", 0]]);
  const before: number = asked.length;
  assert.deepEqual(heard(["pair"], 0), pair);
  assert.deepEqual(heard(["stage", "choir"], 0), [["a", 0]]);
  assert.equal(asked.length, before);
  // No lookup rescanned the speaker bindings.
  assert.equal(speakerReads, setupReads);
});

test("searches disjoint actor windows and selects the central play across overlapping handles", () => {
  for (const size of [8, 16]) {
    let visits = 0;
    const speakers = Array.from({ length: size }, (_, i) => ({
      speaker: "part", actor: "actor-" + i,
      get startFrame() { ++visits; return i; },
      get endFrame() { ++visits; return i + 1; },
    }));
    const asked: unknown[] = [];
    const production = {
      layout: { entries: [
        { type: "play", entryId: "a", start: 0, end: 0.51, activeStart: 0, activeEnd: 0.75 },
        { type: "play", entryId: "b", start: 0.51, end: 1, activeStart: 0.25, activeEnd: 1 },
      ] },
      layerStaged(id: string, _t: number, bodies: readonly string[]) {
        asked.push([id, bodies]);
        return { success: true, value: {
          motion: { bodies: bodies.map((actor) => ({ id: actor })) },
          sample: { bodies: bodies.map(() => ({ type: "absent" })) },
        } };
      },
    } as unknown as IAutoMovieProductionReader;
    const sampler = prepareProductionSoundSampler({
      production, speakers, frameRate: { numerator: size, denominator: 1 },
    });
    assert.ok(visits <= 2 * size);
    visits = 0;
    const cut = size / 2 + 1;
    assert.deepEqual(sampler.cutFrames?.(0, size), [cut]);
    for (const frame of [cut, cut - 1, 0, size - 1, size, cut])
      assert.equal(sampler.bodyAt(["part"], frame), null);
    assert.deepEqual(asked, [["b", ["actor-" + cut]], ["a", ["actor-" + (cut - 1)]],
      ["a", ["actor-0"]], ["b", ["actor-" + (size - 1)]]]);
    assert.ok(visits <= 5 * (Math.log2(size) + 2));
    assert.ok(visits < 5 * size);
  }
});

test("retries failed sound reads at the same frame and caches only successful observations", () => {
  function open(failFirst: boolean) {
    const calls: string[] = [];
    const failed = new Set<string>();
    function read(kind: string, time: number, value: object) {
      assert.equal(time, 0.5);
      calls.push(kind);
      if (failFirst && !failed.has(kind)) {
        failed.add(kind);
        return { success: false, value: null, errors: [{ reason: "temporarily unavailable" }] };
      }
      return { success: true, value };
    }
    const frame = (x: number) => ({
      position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const production = {
      layout: { entries: [{ entryId: "shot", type: "play", activeStart: 0, activeEnd: 1 }] },
      layerCamera(_id: string, t: number) { return read("camera", t, { camera: frame(1) }); },
      layerStaged(_id: string, t: number, bodies: readonly string[]) {
        assert.deepEqual(bodies, ["actor"]);
        return read("stage", t, {
          motion: { bodies: [{ id: "actor" }] },
          sample: { bodies: [{ type: "present", frames: Float64Array.of(2, 0, 0, 0, 0, 0, 1) }] },
        });
      },
      layer(_id: string, t: number) {
        return read("layer", t, { view: { draws: [], environment: {
          spaces: [], placements: [{ id: "prop", path: ["a/b"], frame: frame(3) }],
        } } });
      },
    } as unknown as IAutoMovieProductionReader;
    const sampler = prepareProductionSoundSampler({ production, frameRate: { numerator: 24, denominator: 1 } });
    return { calls, sample: () => [
      sampler.listenerAt(12)?.position.x ?? null,
      sampler.bodyAt(["actor"], 12)?.candidates[0]?.position.x ?? null,
      sampler.siteAt(["a/b"], 12)?.position.x ?? null,
    ] };
  }
  const warm = open(true);
  assert.deepEqual(warm.sample(), [null, null, null]);
  assert.deepEqual(warm.sample(), [1, 2, 3]);
  assert.deepEqual(warm.sample(), open(false).sample());
  assert.deepEqual(warm.calls, ["camera", "stage", "layer", "camera", "stage", "layer"]);
});
