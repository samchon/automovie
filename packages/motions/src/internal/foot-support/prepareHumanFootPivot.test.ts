import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { HumanFootRotation } from "./HumanFootRotation";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "./prepareHumanFootPivot";

describe("prepareHumanFootPivot", async () => {
  const body = await humanFixtureBody("m-average");
  const at = { x: 0.1, y: 0, z: 0.4 };
  const pivot = prepareHumanFootPivot(body, "left", "ball")(at, 20, 10, 3);
  const local = prepareHumanFootOffset(body, "left", "ball")(10);

  test("turns the foot to its heading, pitch and roll and puts the pivot on the point", () => {
    const placed = pivot(-15);
    assert.ok(qclose(placed.rotation, HumanFootRotation(20, -15, 3), 1e-15));
    assert.ok(vclose(AutoMovieEngineVector3.add(placed.ankle, AutoMovieEngineQuaternion.rotateVector(placed.rotation, local)), at, 1e-12));
  });

  test("puts the pivot on a given contact instead", () => {
    const contact = { x: 0, y: 0.05, z: 0 };
    const placed = pivot(0, contact);
    assert.ok(vclose(AutoMovieEngineVector3.add(placed.ankle, AutoMovieEngineQuaternion.rotateVector(placed.rotation, local)), contact, 1e-12));
  });
});
