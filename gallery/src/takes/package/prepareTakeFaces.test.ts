import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotionSample } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { BakedTake } from "../../baked/BakedTake";
import { compareTakeRates } from "../../checks/compareTakeRates";
import type { ITake } from "../structures/ITake";
import { TakeFace } from "../TakeFace";
import { prepareTakeFaces } from "./prepareTakeFaces";

const compiler: AutoMovieCompiler = new AutoMovieCompiler();
const { expression } = compiler.motion.author;
afterAll((): void => compiler.close());

function motion(shown: Omit<IAutoMovieMotionSample, "pose">): IAutoMovieMotionSample {
  return { pose: { skeleton: "body", root: null, joints: [] }, ...shown };
}

/** A take of one still bone at 1 fps, carrying the given faces. */
function take(faces: readonly ITake.IFace[], frames: number, fps: number): ITake {
  return {
    duration: 1,
    track: { fps, frames, orders: [["hips"]], values: new Int16Array(frames * 7) },
    reflection: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    figures: [{ subject: "a", body: "m1", reflected: true, bones: [] }],
    faces,
    props: [],
    timeline: { duration: 1, tracks: [] },
  };
}

describe("prepareTakeFaces", () => {
  test("stores the authored channels of each figure, whatever order the performers come in", () => {
    const recorder = prepareTakeFaces(expression, [{ subject: "a" }, { subject: "b" }]);
    recorder.sample([
      { id: "crate", motion: null },
      { id: "b", motion: motion({ expression: null }) },
      {
        id: "a",
        motion: motion({
          expression: {
            preset: "neutral", intensity: 1,
            blendshapes: [{ channel: "mouthSmileLeft", weight: 0.25 }, { channel: "jawOpen", weight: 0.5 }],
          },
        }),
      },
    ]);
    recorder.sample([{ id: "a", motion: motion({ expression: null }) }, { id: "b", motion: null }]);
    assert.deepEqual(recorder.tracks, [
      { subject: "a", frames: [{ mouthSmileLeft: 250, jawOpen: 500 }, {}] },
      { subject: "b", frames: [{}, {}] },
    ]);
    assert.deepEqual(
      [...TakeFace.weights(recorder.tracks[0]!.frames[0]!)],
      [["mouthSmileLeft", 0.25], ["jawOpen", 0.5]],
    );
  });

  test("resolves a preset to its channels and a spoken vowel to an open jaw", () => {
    const recorder = prepareTakeFaces(expression, [{ subject: "a" }]);
    recorder.sample([{ id: "a", motion: motion({ expression: { preset: "happy", intensity: 1, blendshapes: null } }) }]);
    recorder.sample([{ id: "a", motion: motion({ expression: null, visemes: { aa: 1 } }) }]);
    recorder.sample([{ id: "a", motion: motion({ expression: null, visemes: { sil: 1 } }) }]);
    const [happy, vowel, silence] = recorder.tracks[0]!.frames;
    assert.ok(happy!.mouthSmileLeft! > 0 && happy!.mouthSmileLeft === happy!.mouthSmileRight);
    assert.ok(!("happy" in happy!), "a preset's name is no channel");
    assert.ok(vowel!.jawOpen! > 0);
    assert.deepEqual(silence, {});
  });

  test("rides in a baked take, and a changed frame is found between two rates", () => {
    const row: ITake.IFaceFrame = { eyeBlinkLeft: 1000, eyeBlinkRight: 1000 };
    const sparse: ITake = take([{ subject: "a", frames: [{}, {}] }], 2, 1);
    const dense: ITake = take([{ subject: "a", frames: [{}, row, {}] }], 3, 2);
    assert.deepEqual(BakedTake.decode(BakedTake.encode(dense)).faces, dense.faces);
    assert.deepEqual(compareTakeRates(dense, sparse), { compared: 2, mismatches: 0 });
    assert.deepEqual(
      compareTakeRates(dense, take([{ subject: "a", frames: [{}, row] }], 2, 1)),
      { compared: 2, mismatches: 1, first: { channel: "face:a", frame: 1, seconds: 1 } },
    );
  });
});
