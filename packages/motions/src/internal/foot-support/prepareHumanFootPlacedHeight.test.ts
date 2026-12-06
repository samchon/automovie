import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanFootPlacedHeight } from "./prepareHumanFootPlacedHeight";

const height = prepareHumanFootPlacedHeight({ x: 0, y: -0.05, z: 0.2 });

test("adds the turned offset's height to the ankle's", () => {
  assert.ok(nclose(height({ ankle: { x: 4, y: 0.1, z: 9 }, rotation: AutoMovieEngineQuaternion.identity() }), 0.05, 1e-15));
  const pitched = AutoMovieEngineQuaternion.prepareAxisAngle({ x: -1, y: 0, z: 0 })(90);
  assert.ok(nclose(height({ ankle: { x: 0, y: 0.1, z: 0 }, rotation: pitched }), 0.3, 1e-12));
});
