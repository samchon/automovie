import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shaftStreetFixtureDraw } from "./shaftStreetFixtureDraw";

const ROUNDING: number = 1e-12;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= ROUNDING, JSON.stringify(actual));
}

test("grips the shaft between two heights as a round power bar centred between them", (): void => {
  const written: IAutoMovieAffordance[] = [];
  shaftStreetFixtureDraw({ affordance: (contact): void => void written.push(contact) }, 0.2, 1, 0.1);
  const [post] = written;
  assert.ok(post !== undefined && written.length === 1);
  assert.equal(post.kind, "bar");
  assert.equal(post.grip, "power");
  assert.equal(post.symmetry, "round");
  assert.equal(post.aperture, 0.1);
  assert.ok(Math.abs((post.length ?? NaN) - 0.8) <= ROUNDING);
  near(post.frame.translation, { x: 0, y: 0.6, z: 0 });
  // The bar's line, local +X, runs up the shaft; its outward +Y faces +Z.
  near(AutoMovieEngineQuaternion.rotateVector(post.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(post.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
});
