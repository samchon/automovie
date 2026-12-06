import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { landingEquineSpanishWalk } from "./landingEquineSpanishWalk";

describe("landingEquineSpanishWalk", (): void => {
  const part = (id: string, z: number): IAutoMovieModelPart => ({
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.02, height: 0.2 } },
    material: null,
    attachedBone: null,
    transform: {
      translation: { x: 0, y: 0.3, z },
      // A quarter turn about +X points the bar's +Y forward along +Z.
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
      scale: { x: 1, y: 1, z: 1 },
    },
  });
  const parts: IAutoMovieModelPart[] = [part("fore-left-hoof", 0.1), part("fore-right-hoof", 0.4)];
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  test("reads the named hoof's lower end along the travel axis", (): void => {
    assert.ok(Math.abs(landingEquineSpanishWalk(parts, identity, "fore-left-hoof") - 0.2) <= 1e-12);
    assert.ok(Math.abs(landingEquineSpanishWalk(parts, identity, "fore-right-hoof") - 0.5) <= 1e-12);
  });

  test("moves with the placement", (): void => {
    const moved: IAutoMovieTransform = { ...identity, translation: { x: 1, y: 0, z: 2 } };
    assert.ok(Math.abs(landingEquineSpanishWalk(parts, moved, "fore-left-hoof") - 2.2) <= 1e-12);
  });
});
