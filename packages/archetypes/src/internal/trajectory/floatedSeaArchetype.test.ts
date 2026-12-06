import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";
import { floatedSeaArchetype } from "./floatedSeaArchetype";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `Expected ${expected}, got ${actual}`);
}

/** The plane y = x / 2 - z / 4 + t, whose upward normal is (-2, 4, 1) / sqrt(21). */
const PLANE: AutoMovieArchetypeSea.ISea = {
  heading: 0,
  components: [],
  crest: 4,
  steepest: Math.sqrt(5) / 4,
  elevation: (x: number, z: number, seconds: number): number => x / 2 - z / 4 + seconds,
  slope: (): { x: number; z: number } => ({ x: 0.5, z: -0.25 }),
};

test("heaves the deck by the surface height and aligns its up axis to the surface normal", (): void => {
  for (const rotation of [
    { x: 0, y: 0, z: 0, w: 1 },
    { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  ]) {
    const deck: IAutoMovieTransform = {
      translation: { x: 2, y: 7, z: 4 },
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
    const floated: IAutoMovieTransform = floatedSeaArchetype(PLANE, deck, 3);
    // 7 + (2 / 2 - 4 / 4 + 3).
    assert.deepEqual(floated.translation, { x: 2, y: 10, z: 4 });
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(floated.rotation, { x: 0, y: 1, z: 0 });
    const length: number = Math.sqrt(21);
    near(up.x, -2 / length);
    near(up.y, 4 / length);
    near(up.z, 1 / length);
    assert.deepEqual(floated.scale, { x: 1, y: 1, z: 1 });
  }
});
