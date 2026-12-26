import type { IAutoMovieLight } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmRenderShadow } from "../index";
import { IDENTITY_TRANSFORM } from "../internal/test/engine/IDENTITY_TRANSFORM";

const WHITE = { r: 1, g: 1, b: 1, a: null, hex: null };

describe("AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile", (): void => {
  test("resolves shadow maps across unrelated light sets, policies and filter limits", (): void => {
    const lights: IAutoMovieLight[] = [
      { id: "sun", type: "directional", transform: IDENTITY_TRANSFORM, color: WHITE, intensity: 2, castShadow: true },
      { id: "spot", type: "spot", transform: IDENTITY_TRANSFORM, color: WHITE, intensity: 3, range: 10, coneAngle: 35, castShadow: true },
      { id: "bulb", type: "point", transform: IDENTITY_TRANSFORM, color: WHITE, intensity: 1, range: 6, castShadow: true },
      { id: "panel", type: "area", transform: IDENTITY_TRANSFORM, color: WHITE, intensity: 1, width: 2, height: 1, castShadow: true },
      { id: "fill", type: "point", transform: IDENTITY_TRANSFORM, color: WHITE, intensity: 0.5, range: 4, castShadow: false },
    ];

    // Null policy draws no shadow map.
    const disabled = AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile({ lights, shadows: null });
    assert.ok(disabled.success);
    assert.deepEqual(disabled.value, { enabled: false, type: "pcf", casters: [] });

    // PCF enabled: directional/spot = 1 face, point/area = 6 faces, non-caster omitted.
    const pcf = AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile({
      lights,
      shadows: { enabled: true, type: "pcf" },
    });
    assert.ok(pcf.success);
    assert.equal(pcf.value.type, "pcf");
    assert.deepEqual(pcf.value.casters, [
      { light: "sun", depthFaces: 1, filterDraws: 0 },
      { light: "spot", depthFaces: 1, filterDraws: 0 },
      { light: "bulb", depthFaces: 6, filterDraws: 0 },
      { light: "panel", depthFaces: 6, filterDraws: 0 },
    ]);

    // VSM adds 2 filter draws; unsupported light kinds under filters are refused and omitted.
    const vsm = AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile({
      lights,
      shadows: { enabled: true, type: "vsm" },
      filters: { directional: ["vsm"], spot: ["vsm"], point: ["pcf"], area: ["pcf"] },
    });
    assert.equal(vsm.success, false);
    assert.deepEqual(vsm.value.casters, [
      { light: "sun", depthFaces: 1, filterDraws: 2 },
      { light: "spot", depthFaces: 1, filterDraws: 2 },
    ]);
    assert.equal(vsm.errors.length, 2);
  });
});
