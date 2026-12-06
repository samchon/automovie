import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { soleEquineSpanishWalk } from "./soleEquineSpanishWalk";

describe("soleEquineSpanishWalk", (): void => {
  const bar = (degrees: number): IAutoMovieModelPart => ({
    id: "fore-hoof",
    name: null,
    geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.02, height: 0.2 } },
    material: null,
    attachedBone: null,
    transform: {
      translation: { x: 0, y: 0.3, z: 0.1 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(degrees),
      scale: { x: 1, y: 1, z: 1 },
    },
  });
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  test("an upright bar's sole is its lower end, its radius adding nothing", (): void => {
    assert.ok(Math.abs(soleEquineSpanishWalk(bar(0), identity) - 0.2) <= 1e-12);
  });

  test("a level bar's sole is its centre line less its whole radius", (): void => {
    assert.ok(Math.abs(soleEquineSpanishWalk(bar(90), identity) - 0.28) <= 1e-12);
  });

  test("a tilted bar's sole is its lower end less the radius times the axis's horizontal share", (): void => {
    // Tilted 30 degrees, the lower end sits 0.1 cos 30 below the centre.
    const expected: number = 0.3 - 0.1 * Math.cos(Math.PI / 6) - 0.02 * Math.sin(Math.PI / 6);
    assert.ok(Math.abs(soleEquineSpanishWalk(bar(30), identity) - expected) <= 1e-12);
  });

  test("rises with the placement", (): void => {
    const lifted: IAutoMovieTransform = { ...identity, translation: { x: 3, y: 0.5, z: -2 } };
    assert.ok(Math.abs(soleEquineSpanishWalk(bar(30), lifted) - soleEquineSpanishWalk(bar(30), identity) - 0.5) <= 1e-12);
  });
});
