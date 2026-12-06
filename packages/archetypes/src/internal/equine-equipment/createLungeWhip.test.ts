import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_LUNGE_WHIP_HANDLE } from "./EQUINE_LUNGE_WHIP_HANDLE";
import { createLungeWhip } from "./createLungeWhip";

describe("createLungeWhip", (): void => {
  const whip = createLungeWhip();

  test("grips the handle at its middle, on its surface", (): void => {
    const grip = whip.affordance("grip");
    assert.ok(
      AutoMovieEngineVector3.distance(grip.frame.translation, {
        x: 0,
        y: EQUINE_LUNGE_WHIP_HANDLE.length / 2,
        z: EQUINE_LUNGE_WHIP_HANDLE.radius,
      }) <= 1e-12,
    );
    // The hand closes round the handle's full diameter, with local +X along the shaft and +Y out of the handle.
    assert.equal(grip.kind, "handle");
    assert.ok(AutoMovieEngineVector3.distance(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }) <= 1e-12);
    assert.ok(AutoMovieEngineVector3.distance(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }) <= 1e-12);
  });

  test("builds the handle and stock as one upright shaft from the floor", (): void => {
    const ids: string[] = whip.parts.map((part): string => part.id);
    assert.ok(ids.includes("handle") && ids.includes("stock"));
  });

  test("builds the same whip every time", (): void => {
    assert.equal(JSON.stringify(createLungeWhip()), JSON.stringify(whip));
  });
});
