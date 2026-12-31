import type { IAutoMovieSoundAbsorption } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSoundAbsorption } from "./AutoMovieArchetypeSoundAbsorption";

const { MATERIALS, SURFACES } = AutoMovieArchetypeSoundAbsorption;

/** The share of a surface at one centre. */
const at = (surface: IAutoMovieSoundAbsorption, hz: number): number =>
  surface.bands.find((band) => band.hz === hz)!.absorption;

test("gives every surface its octave bands by rising frequency and a share of the energy in each", (): void => {
  for (const [id, { bands }] of Object.entries(SURFACES)) {
    assert.ok(bands.length === 6 || bands.length === 7, id);
    bands.forEach(({ hz, absorption }, band) => {
      assert.equal(hz, 125 * 2 ** band, id);
      assert.ok(absorption >= 0 && absorption <= 1, `${id} at ${hz} Hz`);
    });
  }
});

test("lets a carpeted and curtained room sound duller than a tiled one", (): void => {
  const { ceramicTiles, carpetTuftedOnFelt, curtainsCottonHeavy } = SURFACES;
  for (const soft of [carpetTuftedOnFelt, curtainsCottonHeavy]) {
    assert.ok(at(soft, 4000) > at(soft, 125));
    assert.ok(at(soft, 4000) > 10 * at(ceramicTiles, 4000));
  }
});

test("names a measured surface for a material or none", (): void => {
  for (const [material, surface] of Object.entries(MATERIALS))
    if (surface !== null) assert.ok(surface in SURFACES, material);
});
