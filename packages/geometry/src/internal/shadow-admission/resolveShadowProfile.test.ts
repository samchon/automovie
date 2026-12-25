import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieResolveShadowProfile } from "@automovie/interface";

import { resolveShadowProfile } from "./resolveShadowProfile";

type IProps = IAutoMovieResolveShadowProfile.IProps;

const lights: IProps["lights"] = [
  { id: "sun", type: "directional", castShadow: true },
  { id: "bulb", type: "point", castShadow: true },
  { id: "panel", type: "area", castShadow: true },
  { id: "fill", type: "spot" },
];
const policy = (type: "pcf" | "vsm", enabled: boolean = true): NonNullable<IProps["shadows"]> => ({ enabled, type });

test("gives each casting light its depth faces and its filtering", () => {
  assert.deepEqual(resolveShadowProfile({ lights, shadows: policy("vsm") }), {
    success: true,
    value: {
      enabled: true,
      type: "vsm",
      casters: [
        { light: "sun", depthFaces: 1, filterDraws: 2 },
        { light: "bulb", depthFaces: 6, filterDraws: 2 },
        { light: "panel", depthFaces: 6, filterDraws: 2 },
      ],
    },
  });
});

test("tells a light that the renderer cannot draw and keeps the others", () => {
  const result = resolveShadowProfile({
    lights,
    shadows: policy("vsm"),
    filters: { directional: ["pcf", "vsm"], point: ["pcf"] },
  });
  assert.deepEqual(result.value.casters.map(({ light }) => light), ["sun"]);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.lights[1].castShadow",
    "$input.lights[2].castShadow",
  ]);
});

test("draws no shadow map without a policy or with a disabled one", () => {
  for (const shadows of [null, policy("pcf", false)])
    assert.deepEqual(resolveShadowProfile({ lights, shadows, filters: {} }), {
      success: true,
      value: { enabled: false, type: "pcf", casters: [] },
    });
});
