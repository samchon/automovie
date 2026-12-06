import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlaceEquinePitch } from "./preparePlaceEquinePitch";

const PLACEMENT: IAutoMovieTransform = {
  translation: { x: 2, y: 0, z: 5 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  scale: { x: 1, y: 1, z: 1 },
};

describe("preparePlaceEquinePitch", (): void => {
  const place = preparePlaceEquinePitch();

  test("keeps a placement with no heading offset or tilt", (): void => {
    assert.equal(place(PLACEMENT, 0, undefined), PLACEMENT);
    assert.equal(place(PLACEMENT, 0, { y: 0, z: 0, pitch: 0 }), PLACEMENT);
  });

  test("offsets and pitches in the body's own frame", (): void => {
    const placed: IAutoMovieTransform = place(PLACEMENT, 0, { y: 0.1, z: 0.3, pitch: Math.PI / 2 });
    // The body faces +X: its forward offset lands along +X.
    assert.ok(vclose(placed.translation, { x: 2.3, y: 0.1, z: 5 }, 1e-12));
    // A positive pitch raises the body's forward.
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(placed.rotation, { x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }, 1e-12));
  });

  test("turns about the body's up by the heading offset", (): void => {
    const placed: IAutoMovieTransform = place(PLACEMENT, 90, undefined);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(placed.rotation, { x: 0, y: 0, z: 1 }), { x: 0, y: 0, z: -1 }, 1e-12));
    assert.deepEqual(placed.translation, PLACEMENT.translation);
  });
});
