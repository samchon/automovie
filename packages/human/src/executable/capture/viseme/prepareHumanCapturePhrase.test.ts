import type { IAutoMovieProductionViseme } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanCapturePhrase } from "./IHumanCapturePhrase";
import { expressHumanCaptureSounds } from "./expressHumanCaptureSounds";
import { prepareHumanCapturePhrase } from "./prepareHumanCapturePhrase";

test.each([16, 32])("preserves a short closure among %i timed cues", (n) => {
  const cues: IAutoMovieProductionViseme[] = Array.from({ length: n }, (_, i) => ({
    phoneme: "a", viseme: "aa", startSample: i * 10, endSample: (i + 1) * 10,
  }));
  // Four frames at 100 fps are 40 ms. Keep a fractional cut and a gap.
  cues[1] = { phoneme: "p", viseme: "PP", startSample: 10, endSample: 14 };
  cues[2]!.startSample = 14;
  cues[3] = { phoneme: "f", viseme: "FF", startSample: 30, endSample: 32.5 };
  cues[4] = { phoneme: "p", viseme: "PP", startSample: 32.5, endSample: 35 };
  cues[5] = { phoneme: "p", viseme: "PP", startSample: 35, endSample: 36 };
  let reads = 0;
  const measured = cues.map((cue) => new Proxy(cue, {
    get(target, key) {
      ++reads;
      return Reflect.get(target, key);
    },
  }));
  const phrase = prepareHumanCapturePhrase({ fps: 100, frames: n * 10, cues: measured });
  const setup = reads;
  const at = [12, 31.25, 33.75, 35, 35.5, 48, 12].map((frame) => phrase.at(frame));
  const seal = expressHumanCaptureSounds({ PP: 1 });
  assert.deepEqual(at, [
    seal, expressHumanCaptureSounds({ FF: 1 }), seal, seal, seal, {}, seal,
  ]);
  assert.ok(setup <= n * 3 && reads === setup, JSON.stringify({ setup, reads }));
});

test("the lips are sealed at the /p/ of the line and apart at the /k/ after it", (): void => {
  const phrase: IHumanCapturePhrase = prepareHumanCapturePhrase();
  function sealed(frame: number): number {
    return phrase.at(frame).mouthClose ?? 0;
  }
  // The four phonemes of "packed" share frames 4 to 14 evenly.
  assert.equal(sealed(5), 1);
  assert.equal(sealed(10), 0);
});
