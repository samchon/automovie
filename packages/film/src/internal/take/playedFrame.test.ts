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

test("a lasting mark depends on the predecessor and the cut, even with identical poses", (): void => {
  function frame(digest: string, second: number, carried: number): unknown {
    const shot = layer([["sand", present(1)]], ["hold"], 0);
    const staged = shot.view.staged!;
    const motion = {
      ...staged.motion,
      layers: [{ body: 0 }],
      history: { bodies: [carried], second, motion: { digest } },
    };
    return playedFrame({ picture: { ...shot, view: { ...shot.view, staged: { ...staged, motion } } } } as unknown as IAutoMovieProductionReader.IFrame);
  }
  assert.notDeepEqual(frame("pressed", 1, 0), frame("clean", 1, 0));
  assert.notDeepEqual(frame("pressed", 1, 0), frame("pressed", 0.5, 0));
  assert.deepEqual(frame("pressed", 1, -1), frame("clean", 0.5, -1));
});

test("an archived handoff is distinct from a fresh surface at any depth", (): void => {
  function frame(carried: number, depth: number): unknown {
    const shot = layer([["sand", present(1)]], ["hold"], 0);
    const staged = shot.view.staged!;
    let motion: object = { ...staged.motion, layers: [{ body: 0 }], digest: "sand", carried: [carried] };
    for (let i = 0; i < depth; ++i)
      motion = {
        ...motion, carried: [0],
        history: { bodies: [0], second: 1, motion },
      };
    return playedFrame({ picture: { ...shot, view: { ...shot.view, staged: { ...staged, motion } } } } as unknown as IAutoMovieProductionReader.IFrame);
  }
  for (const depth of [0, 8, 16]) {
    assert.notDeepEqual(frame(0, depth), frame(-1, depth));
    assert.notDeepEqual(frame(0, depth), frame(1, depth));
    assert.deepEqual(frame(0, depth), frame(0, depth));
  }
});

test("reads the set of lasting surfaces once per frame with history", (): void => {
  const costs: number[] = [];
  for (const count of [8, 16]) {
    const shot = layer(Array.from({ length: count }, (_, i) => [String(i), present(i)]), ["hold"], 0);
    const staged = shot.view.staged!;
    let reads: number = 0;
    const layers = Array.from({ length: count }, (_, i) => ({
      get body(): number { ++reads; return i; },
    }));
    for (const carried of [false, true]) {
      const motion = {
        ...staged.motion, layers,
        ...(carried && { history: {
          bodies: Array.from({ length: count }, (_, i) => count - 1 - i),
          second: 1,
          motion: { digest: "sand" },
        } }),
      };
      playedFrame({ picture: { ...shot, view: { ...shot.view, staged: { ...staged, motion } } } } as unknown as IAutoMovieProductionReader.IFrame);
      costs.push(reads);
    }
  }
  assert.deepEqual(costs, [0, 8, 0, 16]);
});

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
