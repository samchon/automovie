import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IHingedArmSwivelChain } from "./IHingedArmSwivelChain";
import { prepareAimedHingedSwivel } from "./prepareAimedHingedSwivel";

// Upper and lower segments of length 1 hang along -y; the elbow bends about +x.
const CHAIN: IHingedArmSwivelChain = {
  midOffset: { x: 0, y: -1, z: 0 },
  midRest: { x: 0, y: 0, z: 0, w: 1 },
  endOffset: { x: 0, y: -1, z: 0 },
  hinge: { x: 1, y: 0, z: 0 },
};

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("prepareAimedHingedSwivel", () => {
  test("bends the lower segment by the angle in radians about the hinge", () => {
    const { lower } = prepareAimedHingedSwivel(CHAIN, CHAIN.hinge)(Math.PI / 2, { x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(lower.x - Math.SQRT1_2) <= 1e-12 && Math.abs(lower.w - Math.SQRT1_2) <= 1e-12);
    assert.ok(Math.abs(lower.y) <= 1e-12 && Math.abs(lower.z) <= 1e-12);
  });

  test("gives the root-to-end line of the bent chain and the arc that aims it at the goal", () => {
    // Bent a quarter turn, the lower segment points along -z: the end sits at (0, -1, -1).
    const line: IAutoMovieVector3 = { x: 0, y: -Math.SQRT1_2, z: -Math.SQRT1_2 };
    const aimed = prepareAimedHingedSwivel(CHAIN, CHAIN.hinge)(Math.PI / 2, { x: 2, y: 0, z: 0 });
    close(aimed.line, line);
    close(rotateVector(aimed.aim, aimed.line), { x: 1, y: 0, z: 0 });
  });

  test("leaves a straight chain aimed along its own line", () => {
    const aimed = prepareAimedHingedSwivel(CHAIN, CHAIN.hinge)(0, { x: 0, y: -3, z: 0 });
    close(aimed.line, { x: 0, y: -1, z: 0 });
    close(rotateVector(aimed.aim, { x: 0, y: 0, z: 1 }), { x: 0, y: 0, z: 1 });
  });
});
