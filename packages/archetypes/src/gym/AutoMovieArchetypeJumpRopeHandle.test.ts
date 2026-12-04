import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame as Frame, AutoMovieArchetypeJumpRopeHandle as Handle } from "../index";

test("each rope handle centres its grip on its barrel and seats the cord at its tip", (): void => {
  const diameter: number = 0.022225;
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  for (const [handle, length] of [
    ["SR-1S", 0.13335], ["SR-1", 0.17145], ["SR-1L", 0.1905],
  ] as const) {
    const model = Handle.create({ handle });
    const [barrel, ...extra] = model.shapes();
    assert.equal(extra.length, 0);
    assert.ok(barrel?.kind === "capsule");
    assert.ok(Math.abs(2 * barrel.radius - diameter) <= 1e-9);
    assert.ok(Math.abs(2 * (barrel.halfLength + barrel.radius) - length) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.handleLength! - length) <= 1e-9);
    near(barrel.transform.position, { x: 0, y: 0, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(barrel.transform.rotation, { x: 0, y: 1, z: 0 }), forward);

    const grip = model.affordance("grip");
    assert.equal(grip.kind, "handle");
    near(grip.frame.translation, { x: 0, y: 0, z: 0 });
    near(Frame.axis(grip.frame, "x"), forward);
    assert.ok(Math.abs(grip.length! - length) <= 1e-9);
    assert.ok(Math.abs(grip.aperture! - diameter) <= 1e-9);

    const socket = model.affordance("cordSocket");
    assert.equal(socket.kind, "socket");
    near(socket.frame.translation, { x: 0, y: 0, z: length / 2 });
    near(Frame.axis(socket.frame, "y"), forward);
  }
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-9);
}
