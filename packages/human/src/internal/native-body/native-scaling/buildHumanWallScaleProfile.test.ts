import { nclose } from "@automovie/config";
import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { buildHumanWallScaleProfile } from "./buildHumanWallScaleProfile";

test("a lateral shoulder pin cannot stop the depth gradient through the chest", (): void => {
  const sites: [number, AutoMovieVector2Tuple][] = [
    [100, [1, 1]],
    [300, [2, 1]],
  ];
  const wall: (s: number) => AutoMovieVector2Tuple =
    buildHumanWallScaleProfile(sites, 200, 1.2);
  const profile: AutoMovieHumanNativeScaleProfile.IScale | null =
    AutoMovieHumanNativeScaleProfile.of(wall);
  assert.ok(profile);
  // The quintic with zero end slopes and curvatures reaches 53/512 of
  // its rise at one quarter. Its midpoint slope is 15/8 per unit span.
  assert.ok(nclose(wall(150)[0], 1 + 53 / 512, 1e-14));
  const middle: AutoMovieHumanNativeScaleProfile.IJet = profile.jet(200);
  assert.ok(nclose(middle.first[0], 15 / 1600, 1e-14));
  assert.ok(nclose(middle.first[1], 0, 1e-14));
  assert.ok(nclose(middle.second[1], 0, 1e-14));
  assert.ok(nclose(middle.value[1], 1.2, 1e-14));
  assert.ok(nclose(wall(250)[0], 2 - 53 / 512, 1e-14));
  sites[0][1][0] = 3;
  sites[1][1][1] = 2;
  assert.ok(nclose(profile.jet(100).value[0], 1, 1e-14));
  assert.ok(nclose(profile.jet(300).value[1], 1, 1e-14));
});

test("coincident pins must agree and every material station and ratio must be finite", (): void => {
  const site: [number, AutoMovieVector2Tuple] = [200, [1.1, 1.2]];
  assert.ok(nclose(buildHumanWallScaleProfile([site], 200, 1.2)(200)[0], 1.1, 1e-14));
  assert.throws((): void => {
    buildHumanWallScaleProfile([site], 200, 1.1);
  }, /conflict/);
  for (const invalid of [NaN, Infinity, -Infinity]) {
    assert.throws((): void => {
      buildHumanWallScaleProfile([site], invalid, 1.2);
    });
    assert.throws((): void => {
      buildHumanWallScaleProfile([site], 210, invalid);
    });
    assert.throws((): void => {
      buildHumanWallScaleProfile([[invalid, [1, 1]]], 210, 1.2);
    });
    assert.throws((): void => {
      buildHumanWallScaleProfile([[200, [invalid, 1]]], 210, 1.2);
    });
  }
});
