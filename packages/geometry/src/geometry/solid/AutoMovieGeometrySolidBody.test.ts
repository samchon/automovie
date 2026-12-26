import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolidBody } from "./AutoMovieGeometrySolidBody";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

describe("AutoMovieGeometrySolidBody", (): void => {
  test("verifies create, atlas, draw, publish and ended across scales and orientations", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const planeSurface = (name: string, zOff: number): IAutoMovieSolidSurface => ({
        name,
        orientation: 1,
        domain: [0, 10 * scale],
        jet: (u: number, v: number) => ({
          success: true,
          value: {
            p: [u, v, zOff],
            u: [1, 0, 0],
            v: [0, 1, 0],
            uu: [0, 0, 0],
            uv: [0, 0, 0],
            vv: [0, 0, 0],
          },
        }),
      });

      const body = AutoMovieGeometrySolidBody.create("box", [
        {
          surface: planeSurface("faceA", 0),
          stations: [0, 5 * scale, 10 * scale],
          phases: [0, 5 * scale, 10 * scale],
        },
        {
          surface: planeSurface("faceB", scale),
          stations: [0, 5 * scale, 10 * scale],
          phases: [0, 5 * scale, 10 * scale],
        },
      ]);
      assert.equal(body.faces.length, 2);
      assert.equal(AutoMovieGeometrySolidBody.ended(body, 0, "start"), false);
      assert.equal(AutoMovieGeometrySolidBody.ended(body, 0, "end"), false);

      const fullAtlas = AutoMovieGeometrySolidBody.atlas(body);
      assert.deepEqual(fullAtlas.index, [0, 1]);
      assert.equal(fullAtlas.atlas.faces.length, 2);
      const kept = fullAtlas.atlas.kept(0, 5 * scale, 5 * scale);
      assert.equal(kept.success && kept.value, true);
      const across = fullAtlas.atlas.across(0, 5 * scale, 5 * scale);
      assert.equal(across.success && across.value === null, true);

      const partialAtlas = AutoMovieGeometrySolidBody.atlas(body, 0);
      assert.deepEqual(partialAtlas.index, [1]);

      const drawn = AutoMovieGeometrySolidBody.draw(body);
      assert.equal(drawn.success, true);
      assert.ok(body.mesh.indices.length > 0);

      const published = AutoMovieGeometrySolidBody.publish(body);
      assert.equal(published.name, "box");
      assert.equal(published.faces.length, 2);
      assert.equal(published.faces[0]!.chain, "faceA");
    }
  });
});
