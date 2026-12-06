import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectPracticalPropClips } from "./selectPracticalPropClips";

function clip(id: string, tracks: IAutoMovieTrack["channel"][]): IAutoMovieClip {
  return {
    id,
    name: null,
    duration: 1,
    loop: "none",
    tracks: tracks.map(
      (channel: IAutoMovieTrack["channel"]): IAutoMovieTrack => ({
        channel,
        times: [0, 1],
        values: [0, 0],
        interpolation: "linear",
      }),
    ),
  };
}

const PROP = {
  id: "torch",
  model: "m",
  transform: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  motion: null,
  pose: null,
};

describe("selectPracticalPropClips", (): void => {
  const moves: IAutoMovieClip = clip("moves", [
    { kind: "node", node: "other", path: "translation" },
    { kind: "node", node: "torch", path: "rotation" },
  ]);
  const morphs: IAutoMovieClip = clip("morphs", [
    { kind: "node", node: "torch", path: "weights" },
  ]);
  const lights: IAutoMovieClip = clip("lights", [
    { kind: "pointer", pointer: "/lights/torch/intensity", valueType: "scalar" },
  ]);
  const scales: IAutoMovieClip = clip("scales", [
    { kind: "node", node: "torch", path: "scale" },
  ]);

  test("keeps, in order, every clip with a transform track on the prop", (): void => {
    assert.deepEqual(
      selectPracticalPropClips(PROP, [moves, morphs, lights, scales]).map(
        (selected: IAutoMovieClip): string => selected.id,
      ),
      ["moves", "scales"],
    );
  });

  test("morph weights, pointers and other nodes do not move the prop", (): void => {
    assert.deepEqual(selectPracticalPropClips(PROP, [morphs, lights]), []);
  });

  test("no object clips select nothing", (): void => {
    assert.deepEqual(selectPracticalPropClips(PROP, undefined), []);
  });
});
