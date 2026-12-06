import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dialogueFrameLevels } from "./dialogueFrameLevels";

describe("dialogueFrameLevels", (): void => {
  const film = { fps: 24, sampleRate: 48_000 as const };

  test("gives each frame the RMS of its 2000 samples and treats missing samples as silence", (): void => {
    const samples: Float32Array = new Float32Array(5000).fill(0.5);
    const levels: Float64Array = dialogueFrameLevels(film, { startFrame: 0, endFrame: 3 }, samples);
    assert.equal(levels.length, 3);
    assert.equal(levels[0], 0.5);
    assert.equal(levels[1], 0.5);
    assert.ok(Math.abs(levels[2]! - Math.sqrt((1000 * 0.25) / 2000)) < 1e-12);
  });

  test("measures from the line's own first sample", (): void => {
    const samples: number[] = [...new Array(2000).fill(1), ...new Array(2000).fill(0)];
    const levels: Float64Array = dialogueFrameLevels(film, { startFrame: 100, endFrame: 102 }, samples);
    assert.deepEqual([...levels], [1, 0]);
  });

  test("returns no levels for an empty span", (): void => {
    assert.equal(dialogueFrameLevels(film, { startFrame: 5, endFrame: 5 }, [1]).length, 0);
  });

  test("measures RMS dialogue level on the film clock", (): void => {
    const samples: Float32Array = Float32Array.from(
      { length: 4000 },
      (_: unknown, index: number): number =>
        index < 2000
          ? 0
          : 0.1 * Math.SQRT2 * Math.sin((2 * Math.PI * 1200 * index) / 48_000),
    );
    const levels: Float64Array = dialogueFrameLevels(
      { fps: 24, sampleRate: 48_000 },
      { startFrame: 10, endFrame: 12 },
      samples,
    );
    assert.deepEqual(levels.length, 2, "two frames");
    assert.deepEqual(levels[0], 0, "silent frame");
    assert.equal(Math.abs(levels[1]! - 0.1) <= 1e-6, true, "sine frame");
  });
});
