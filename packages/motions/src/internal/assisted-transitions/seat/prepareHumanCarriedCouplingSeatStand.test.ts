import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanCarriedCouplingSeatStand } from "./prepareHumanCarriedCouplingSeatStand";

test("stands the borne body where its turned seat points land on average on their placed points", () => {
  const stand = prepareHumanCarriedCouplingSeatStand();
  const seats = [
    { point: { x: 0.1, y: 0, z: 0 }, placed: { x: 1, y: 0.5, z: -0.1 } },
    { point: { x: -0.1, y: 0, z: 0 }, placed: { x: 1, y: 0.5, z: 0.1 } },
  ] as never;
  const placed = stand(seats, 90);
  assert.ok(qclose(placed.rotation, AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90), 1e-15));
  // At yaw 90 the seat's +X turns to -Z, so both seats agree on a stand at (1, 0.5, 0).
  assert.ok(vclose(placed.position, { x: 1, y: 0.5, z: 0 }, 1e-12));
});
