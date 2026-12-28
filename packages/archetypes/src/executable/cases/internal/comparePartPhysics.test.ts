import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { comparePartPhysics } from "./comparePartPhysics";

const ball: IAutoMoviePhysicalShape = {
  kind: "sphere",
  id: "ball",
  radius: 1,
  material: "wood",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

for (const count of [8, 16])
  test(`matches ${count} links in either order and reports the first differing key`, () => {
    const keys = Array.from({ length: count }, (_, i) => `link${i}`);
    const lowSolids = Object.fromEntries(keys.map((key) => [key, [ball]]).reverse());
    const highSolids = Object.fromEntries(keys.map((key) => [key, [ball]]));
    const compare = () => comparePartPhysics({
      key: "ball",
      owner: "AC14",
      target: "ball",
      lowProps: null,
      highProps: null,
      lowJoints: [],
      highJoints: [],
      lowSites: [],
      highSites: [],
      lowSolids,
      highSolids,
    }).map(({ detail }) => detail);
    assert.deepEqual(compare(), []);
    highSolids.link7 = [];
    highSolids.link2 = [{ ...ball, radius: 2 }];
    assert.deepEqual(compare(), ["solids[link2][0] (sphere) differs between low and high"]);
    delete highSolids.link2;
    highSolids.extra = [ball];
    assert.deepEqual(compare(), [`solid link keys differ: low=${count} vs high=${count}`]);
  });
