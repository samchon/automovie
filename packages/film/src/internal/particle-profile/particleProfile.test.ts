import { nclose } from "@automovie/config";
import type { IAutoMovieEffectRecipe } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PARTICLE_PROFILE } from "./PARTICLE_PROFILE";
import { findParticleProfileFault } from "./findParticleProfileFault";
import { measureParticleCover } from "./measureParticleCover";
import { readParticleProfile } from "./readParticleProfile";

describe("the profile of a particle", (): void => {
  test("a profile left out is full to 0.28, half at 0.39 and gone at 0.5", (): void => {
    assert.equal(findParticleProfileFault(PARTICLE_PROFILE), null);
    for (const [radius, cover] of [[0, 1], [0.28, 1], [0.39, 0.5], [0.5, 0], [0.6, 0]] as const)
      assert.ok(nclose(measureParticleCover(PARTICLE_PROFILE, radius), cover, 1e-12), String(radius));
  });

  test("one step draws a hard disc and three draw a ring", (): void => {
    assert.equal(measureParticleCover([{ radius: 0.4, cover: 0.7 }], 0.4), 0.7);
    assert.equal(measureParticleCover([{ radius: 0.4, cover: 0.7 }], 0.41), 0);
    const ring: IAutoMovieEffectRecipe.IParticleCover[] = [
      { radius: 0.2, cover: 0 }, { radius: 0.3, cover: 1 }, { radius: 0.4, cover: 0 },
    ];
    // At a quarter of the way 3/16 - 2/64 = 5/32 of the step is done.
    for (const [radius, cover] of [[0.1, 0], [0.225, 5 / 32], [0.3, 1], [0.325, 27 / 32]] as const)
      assert.ok(nclose(measureParticleCover(ring, radius), cover, 1e-12), String(radius));
  });

  test("a shape covers the disc of its mean outline", (): void => {
    const sheet = { positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], normals: null, uvs: null, skin: null, indices: [0, 1, 2, 0, 2, 3] };
    const [leaf] = readParticleProfile({ shape: sheet });
    assert.ok(nclose(Math.PI * leaf!.radius ** 2, 1 / 2, 1e-12));
    // A corner of a cube: three right triangles and the slanted one.
    const solid = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1], normals: null, uvs: null, skin: null, indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3] };
    const [chip] = readParticleProfile({ shape: solid });
    assert.ok(nclose(Math.PI * chip!.radius ** 2, (3 / 2 + Math.sqrt(3) / 2) / 4, 1e-12));
    assert.equal(readParticleProfile({}), PARTICLE_PROFILE);
  });

  test("names the step that cannot be drawn", (): void => {
    assert.match(findParticleProfileFault([])!, /no step/u);
    assert.match(findParticleProfileFault([{ radius: 0.6, cover: 1 }])!, /0\.6/u);
    assert.match(findParticleProfileFault([{ radius: 0.1, cover: Number.NaN }])!, /NaN/u);
    assert.match(findParticleProfileFault([{ radius: 0.2, cover: 1 }, { radius: 0.2, cover: 0 }])!, /Step 1/u);
  });
});
