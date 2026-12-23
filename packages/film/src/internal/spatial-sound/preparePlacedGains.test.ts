import { nclose } from "@automovie/config";
import type { IAutoMovieSoundPlace, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STEREO_STAGE } from "./STEREO_STAGE";
import { preparePlacedGains } from "./preparePlacedGains";

const FRAME: number = 2000;
const LEFT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const RIGHT: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };

/** The two gains at the given samples of a sound that starts at frame 5. */
function heard(place: IAutoMovieSoundPlace | undefined, samples: readonly number[]): number[][] {
  const gainsAt: ReturnType<typeof preparePlacedGains> =
    preparePlacedGains(STEREO_STAGE, place, 5, (frame: number): number => frame * FRAME);
  return samples.map((at: number): number[] => Array.from(gainsAt(at)));
}

function close(actual: number[][], expected: number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [row, gains] of expected.entries())
    for (const [channel, gain] of gains.entries()) assert.ok(nclose(actual[row]![channel]!, gain, 1e-9));
}

describe("preparePlacedGains", (): void => {
  test("puts a sound ahead as loud as one without a place, and one at a side in its loudspeaker", (): void => {
    close(heard(undefined, [0]), [[1, 1]]);
    close(heard({ keys: [{ frame: 90, position: { x: 0, y: 0, z: -4 } }] }, [0, 7000]), [[1, 1], [1, 1]]);
    close(heard({ keys: [{ frame: 0, position: RIGHT }] }, [0]), [[0, Math.SQRT2]]);
  });

  test("moves between two keys, holds outside them and jumps at a cut", (): void => {
    const from: IAutoMovieVector3 = { x: -1, y: 0, z: -1 };
    const to: IAutoMovieVector3 = { x: 1, y: 0, z: -1 };
    const [before, first, middle, last, after]: number[][] = heard(
      { keys: [{ frame: 6, position: from }, { frame: 8, position: to }] },
      [0, FRAME, 2 * FRAME, 3 * FRAME, 9 * FRAME]);
    close([before!, middle!, after!], [first!, [1, 1], last!]);
    // The two ends mirror each other.
    close([first!], [[last![1]!, last![0]!]]);
    close(
      heard({ keys: [{ frame: 0, position: LEFT }, { frame: 6, position: RIGHT, cut: true }] }, [0, FRAME - 1, FRAME]),
      [[Math.SQRT2, 0], [Math.SQRT2, 0], [0, Math.SQRT2]]);
  });

  test("lets a sound fall by half for each doubling beyond its reference distance", (): void => {
    function ahead(metres: number): number[][] {
      return heard({ referenceMeters: 2, keys: [{ frame: 0, position: { x: 0, y: 0, z: -metres } }] }, [0]);
    }
    close([...ahead(1), ...ahead(4), ...ahead(16)], [[1, 1], [0.5, 0.5], [0.125, 0.125]]);
  });
});
