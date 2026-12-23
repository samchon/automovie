import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieLightProperty, IAutoMovieLightOverride } from "@automovie/interface";

import { animatedLightProperties } from "./animatedLightProperties";
import { formatAnimationLightPointer } from "./light-pointers/formatAnimationLightPointer";
import { isAnimatedLightProperty } from "./light-pointers/isAnimatedLightProperty";
import { parseAnimationLightPointer } from "./light-pointers/parseAnimationLightPointer";

describe("the size of a panel", () => {
  test("is carried by an area light alone and has no zero", () => {
    for (const property of ["width", "height"] as const) {
      const { carries, bounds, valueType, write } = animatedLightProperties[property];
      assert.deepEqual(["directional", "point", "spot", "area"].map(carries), [false, false, false, true]);
      assert.deepEqual(bounds, { min: 0, max: Infinity, inclusiveMin: false });
      assert.equal(valueType, "scalar");
      const override: IAutoMovieLightOverride = {};
      write(override, [0.4]);
      assert.deepEqual(override, { [property]: 0.4 });
    }
  });
});

describe("light pointer grammar", () => {
  test("admits precisely the published properties", () => {
    const properties: AutoMovieLightProperty[] = [
      "intensity", "color", "range", "coneAngle", "width", "height", "position", "rotation",
    ];
    for (const property of properties) {
      const pointer = "/lights/lamp/" + property;
      assert.equal(isAnimatedLightProperty(property), true);
      assert.deepEqual(parseAnimationLightPointer(pointer), { light: "lamp", property });
      assert.equal(formatAnimationLightPointer("lamp", property), pointer);
    }
  });

  test("formats and reads exactly one RFC 6901 token", () => {
    const pointer = "/lights/a~1b~0c~01/intensity";
    const light = "a/b~c~1";
    assert.equal(formatAnimationLightPointer(light, "intensity"), pointer);
    assert.deepEqual(parseAnimationLightPointer(pointer), {
      light,
      property: "intensity",
    });
  });

  test("refuses malformed paths and inherited properties", () => {
    for (const pointer of [
      "/lights/lamp",
      "/lights/lamp/intensity/x",
      "lights/lamp/intensity",
      "x/lights/lamp/intensity",
      "/cameras/0/fovY",
      "/lights/lamp/temperature",
      "/lights//intensity",
      "/lights/a~2b/intensity",
      "/lights/a~/intensity",
      "/lights/lamp/constructor",
    ])
      assert.equal(parseAnimationLightPointer(pointer), null, pointer);
    for (const name of ["temperature", "constructor", "toString", "__proto__"]) {
      assert.equal(isAnimatedLightProperty(name), false);
    }
  });
});
