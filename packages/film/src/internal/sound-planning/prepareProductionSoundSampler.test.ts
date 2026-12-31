import type { IAutoMovieProductionReader } from "@automovie/interface";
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
