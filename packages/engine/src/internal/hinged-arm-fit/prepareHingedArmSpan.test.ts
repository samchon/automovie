import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHingedArmSpan } from "./prepareHingedArmSpan";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareHingedArmSpan", (): void => {
  test("admits segments at least 1e-6 m long and gates shorter segments before reading span geometry", (): void => {
    const admitted = prepareHingedArmSpan({
      midOffset: { x: 0, y: 0, z: 0.25 },
      midRest: IDENTITY,
      endOffset: { x: 0, y: 0, z: 0.25 },
      hinge: { x: 1, y: 0, z: 0 },
    });
    assert.equal(admitted.valid, true);
    assert.ok(admitted.geometry !== null && Math.abs(admitted.geometry.span - 0.125) <= 1e-15);

    const validSegmentsCollinearHinge = prepareHingedArmSpan({
      midOffset: { x: 0, y: 0, z: 0.25 },
      midRest: IDENTITY,
      endOffset: { x: 0, y: 0, z: 0.25 },
      hinge: { x: 0, y: 0, z: 1 },
    });
    assert.equal(validSegmentsCollinearHinge.valid, true);
    assert.equal(validSegmentsCollinearHinge.geometry, null);

    const shortEnd = prepareHingedArmSpan({
      midOffset: { x: 0, y: 0, z: 0.25 },
      midRest: IDENTITY,
      endOffset: { x: 0, y: 0, z: 5e-7 },
      hinge: { x: 1, y: 0, z: 0 },
    });
    assert.equal(shortEnd.valid, false);
    assert.equal(shortEnd.geometry, null);
  });
});
