import type { IAutoMovieFilmLayer, IAutoMovieProductionReader, IAutoMovieStagedSampleBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playedFrame } from "./playedFrame";

function present(x: number): IAutoMovieStagedSampleBody {
  return { type: "present", frames: Float64Array.of(x, 0, 0, 0, 0, 0, 1), velocities: null, rates: null,
    values: new Float64Array(0), loose: [], looseSpeeds: null, cells: [] };
}

/** A layer whose motion has these bodies and relations, of which the numbered ones hold. */
function layer(bodies: readonly (readonly [id: string, state: IAutoMovieStagedSampleBody])[], relations: readonly string[], held: number): IAutoMovieFilmLayer {
  return { type: "play", entryId: "a", view: { shotId: "shot", staged: {
    motion: { bodies: bodies.map(([id]) => ({ id, rig: { digest: id } })), relations: relations.map((id) => ({ statement: { path: [id], passes: [] } })) },
    sample: { second: 1, side: "right", bodies: bodies.map(([, state]) => state), relations: Int32Array.of(held) },
  } } } as unknown as IAutoMovieFilmLayer;
}

test("a frame before a join is the same although the staging changes after it", (): void => {
  const parent: IAutoMovieFilmLayer = layer([["cup", present(1)]], ["hold"], 0);
  // The branch adds a body that comes later and a relation that is written first.
  const child: IAutoMovieFilmLayer = layer([["dog", { type: "absent" }], ["cup", present(1)]], ["bark", "hold"], 1);
  const other: IAutoMovieFilmLayer = layer([["cup", present(1.5)]], ["hold"], 0);
  for (const picture of [
    (shown: IAutoMovieFilmLayer) => shown,
    (shown: IAutoMovieFilmLayer) => ({ type: "blend", kind: "dissolve", outgoing: parent, incoming: shown, weights: [0.5, 0.5] }),
    (shown: IAutoMovieFilmLayer) => ({ type: "stack", layers: [{ layer: shown, weight: 1 }] }),
  ]) {
    const [first, same, moved] = [parent, child, other].map((shown) =>
      playedFrame({ productionSecond: 1, live: "a", shown: "a", picture: picture(shown) } as unknown as IAutoMovieProductionReader.IFrame));
    assert.deepEqual(same, first);
    assert.notDeepEqual(moved, first);
  }
});
