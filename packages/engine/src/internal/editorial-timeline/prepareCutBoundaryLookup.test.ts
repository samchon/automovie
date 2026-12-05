import type { IAutoMovieClip } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareCutBoundaryLookup } from "./prepareCutBoundaryLookup";

/** A one-track clip whose tracks list counts its reads. */
function counted(): { clips: IAutoMovieClip[]; reads: { tracks: number } } {
  const reads = { tracks: 0 };
  const tracks = [
    {
      channel: { kind: "node" as const, node: "cup", path: "translation" as const },
      times: [0, 2],
      values: [0, 0, 0, 2, 0, 0],
      interpolation: "linear" as const,
    },
  ];
  const clip = {
    id: "c",
    name: null,
    duration: 2,
    loop: "none" as const,
    get tracks() {
      ++reads.tracks;
      return tracks;
    },
  };
  return { clips: [clip], reads };
}

describe("prepareCutBoundaryLookup", (): void => {
  test("prepares each clip list once and shares its samples by second", (): void => {
    const { clips, reads } = counted();
    const boundaryOf = prepareCutBoundaryLookup();
    const first = boundaryOf(clips, 1, false);
    const preparation: number = reads.tracks;
    assert.ok(preparation > 0);
    assert.equal(boundaryOf(clips, 1, false), first);
    boundaryOf(clips, 1.5, true);
    assert.equal(reads.tracks, preparation);
  });

  test("separate clip lists are prepared separately", (): void => {
    const a = counted();
    const b = counted();
    const boundaryOf = prepareCutBoundaryLookup();
    boundaryOf(a.clips, 1, false);
    boundaryOf(b.clips, 1, false);
    assert.ok(a.reads.tracks > 0 && b.reads.tracks > 0);
    assert.equal(a.reads.tracks, b.reads.tracks);
  });
});
