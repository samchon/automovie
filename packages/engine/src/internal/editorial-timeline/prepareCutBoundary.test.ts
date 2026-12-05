import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { channelKey } from "../scene-graph/resolve/channelKey";
import type { CutBoundary } from "./CutBoundary";
import type { CutBoundaryReader } from "./CutBoundaryReader";
import type { ICutBoundarySample } from "./ICutBoundarySample";
import { prepareCutBoundary } from "./prepareCutBoundary";

function track(
  path: "translation" | "scale",
  times: number[],
  interpolation: IAutoMovieTrack["interpolation"],
): IAutoMovieTrack {
  return {
    channel: { kind: "node", node: "cup", path },
    times,
    values: times.flatMap((time: number): number[] => [time, 0, 0]),
    interpolation,
  };
}

function clip(loop: IAutoMovieClip["loop"], tracks: IAutoMovieTrack[]): IAutoMovieClip {
  return { id: "c", name: null, duration: 2, loop, tracks };
}

const TRANSLATION: string = channelKey({ kind: "node", node: "cup", path: "translation" });
const SCALE: string = channelKey({ kind: "node", node: "cup", path: "scale" });

function sample(boundary: CutBoundary): ICutBoundarySample {
  assert.equal(boundary.success, true);
  return boundary as ICutBoundarySample;
}

describe("prepareCutBoundary", (): void => {
  test("the incoming side reads the inclusive sample without left limits", (): void => {
    const read: CutBoundaryReader = prepareCutBoundary([
      clip("none", [track("translation", [0, 2], "linear")]),
    ]);
    const boundary: ICutBoundarySample = sample(read(0.5, false));
    assert.deepEqual(boundary.channels[boundary.places.get(TRANSLATION)!]!.value, [0.5, 0, 0]);
    assert.equal(boundary.discontinuities, undefined);
  });

  test("the outgoing side marks a STEP key and a track's first key, not an interpolated second", (): void => {
    const read: CutBoundaryReader = prepareCutBoundary([
      clip("none", [
        track("translation", [0, 1, 2], "step"),
        track("scale", [1, 2], "linear"),
      ]),
    ]);
    const atKey: ICutBoundarySample = sample(read(1, true));
    assert.equal(atKey.discontinuities![atKey.places.get(TRANSLATION)!], true);
    assert.equal(atKey.discontinuities![atKey.places.get(SCALE)!], true);
    const between: ICutBoundarySample = sample(read(1.5, true));
    assert.equal(between.discontinuities![between.places.get(TRANSLATION)!], false);
    assert.equal(between.discontinuities![between.places.get(SCALE)!], false);
  });

  test("a repeating clip wraps at its duration", (): void => {
    const read: CutBoundaryReader = prepareCutBoundary([
      clip("repeat", [track("translation", [0, 2], "linear")]),
    ]);
    const wrap: ICutBoundarySample = sample(read(2, true));
    assert.equal(wrap.discontinuities![wrap.places.get(TRANSLATION)!], true);
  });

  test("a later-starting track takes the channel's authority", (): void => {
    // The second clip's track starts at 0.5 on the same channel, so its
    // interpolated read at 1.5 is continuous although the first clip steps.
    const read: CutBoundaryReader = prepareCutBoundary([
      clip("none", [track("translation", [0, 1.5], "step")]),
      clip("none", [track("translation", [0.5, 2], "linear")]),
    ]);
    const boundary: ICutBoundarySample = sample(read(1.5, true));
    assert.equal(boundary.discontinuities![boundary.places.get(TRANSLATION)!], false);
  });

  test("each second is sampled once per side and shared", (): void => {
    const read: CutBoundaryReader = prepareCutBoundary([
      clip("none", [track("translation", [0, 2], "linear")]),
    ]);
    assert.equal(read(1, false), read(1, false));
    assert.equal(read(1, true), read(1, true));
    assert.equal(sample(read(1, true)).channels, sample(read(1, false)).channels);
  });
});
