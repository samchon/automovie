import type { IAutoMovieFilmOptics } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFilmResponse } from "../index";

test("respondFilmColor adapts the Planckian white of the stated temperature to the D65 working white", (): void => {
  const light: [number, number, number] =
    AutoMovieEngineFilmResponse.autoMoviePlanckianWhite(3200);
  const radiance: [number, number, number] = [
    (0.18 * 1000 * light[0]) / Math.PI,
    (0.18 * 1000 * light[1]) / Math.PI,
    (0.18 * 1000 * light[2]) / Math.PI,
  ];
  const optics: IAutoMovieFilmOptics = {
    ev100: Math.log2((1000 * 100) / 250),
    toneMapping: "none",
  };
  function bytes(color: readonly number[]): number[] {
    return color.map((value: number): number =>
      Math.round(Math.min(1, Math.max(0, value)) * 255),
    );
  }
  const warm: number[] = bytes(
    AutoMovieEngineFilmResponse.respondAutoMovieFilmColor({
      color: radiance,
      optics,
    }),
  );
  assert.equal(warm[0]! > warm[2]! + 20, true, "unbalanced is warm");
  const balanced: number[] = bytes(
    AutoMovieEngineFilmResponse.respondAutoMovieFilmColor({
      color: radiance,
      optics: { ...optics, whiteBalance: 3200 },
    }),
  );
  assert.equal(
    Math.max(...balanced) - Math.min(...balanced) <= 2,
    true,
    "balanced is neutral",
  );
  const cool: [number, number, number] =
    AutoMovieEngineFilmResponse.autoMoviePlanckianWhite(12000);
  assert.equal(
    light[0] > light[1] && light[1] > light[2] && cool[2] > cool[0],
    true,
    "3200 K is warm and 12000 K cool",
  );
});
