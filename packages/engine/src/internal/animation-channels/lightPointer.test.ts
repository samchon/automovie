import type { AutoMovieLightProperty } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineLightChannelProperties, AutoMovieEngineResolve } from "../../index";
import { formatAnimationLightPointer } from "./light-pointers/formatAnimationLightPointer";
import { isAnimatedLightProperty } from "./light-pointers/isAnimatedLightProperty";
import { parseAnimationLightPointer } from "./light-pointers/parseAnimationLightPointer";

describe("light pointer grammar", () => {
  test("admits precisely the six published properties", () => {
    const properties: AutoMovieLightProperty[] = [
      "intensity", "color", "range", "coneAngle", "position", "rotation",
    ];
    assert.deepEqual(Object.keys(AutoMovieEngineLightChannelProperties), properties);
    for (const property of properties) {
      const pointer = "/lights/lamp/" + property;
      assert.equal(isAnimatedLightProperty(property), true);
      assert.equal(AutoMovieEngineResolve.isLightProperty(property), true);
      assert.deepEqual(parseAnimationLightPointer(pointer), { light: "lamp", property });
      assert.equal(formatAnimationLightPointer("lamp", property), pointer);
    }
  });

  test("formats and reads exactly one RFC 6901 token through the public entry", () => {
    const pointer = "/lights/a~1b~0c~01/intensity";
    const light = "a/b~c~1";
    assert.equal(AutoMovieEngineResolve.formatLightPointer(light, "intensity"), pointer);
    assert.deepEqual(AutoMovieEngineResolve.parseLightPointer(pointer), {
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
      assert.equal(AutoMovieEngineResolve.isLightProperty(name), false);
    }
    assert.equal(AutoMovieEngineResolve.parseLightPointer("/lights/a~2b/intensity"), null);
  });
});
