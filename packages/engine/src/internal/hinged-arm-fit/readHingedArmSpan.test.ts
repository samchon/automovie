import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHingedArmSpan } from "./prepareHingedArmSpan";
import { readHingedArmSpan } from "./readHingedArmSpan";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("readHingedArmSpan and prepareHingedArmSpan", (): void => {
  test("computes squared-distance harmonic coefficients k + alpha cos(theta) + beta sin(theta) for an orthogonal hinge", (): void => {
    // Upper segment along +Z (0, 0, 0.3), lower segment along +Z (0, 0, 0.4), hinge +X (1, 0, 0), midRest = identity:
    // k = 0.09 + 0.16 = 0.25, radius = 0.4, unit = (0, 0, 1), cross(X, Z) = (0, -1, 0),
    // alpha = 2 * 0.4 * 0.3 = 0.24, beta = 0 -> span = 0.24, phase = 0!
    // At theta = 0 (straight), squared reach = k + alpha = 0.49 = 0.7^2; at theta = pi (folded), k - alpha = 0.01 = 0.1^2!
    const chain = {
      midOffset: { x: 0, y: 0, z: 0.3 },
      midRest: IDENTITY,
      endOffset: { x: 0, y: 0, z: 0.4 },
      hinge: { x: 2, y: 0, z: 0 },
    };

    const geom = readHingedArmSpan(chain)!;
    assert.ok(geom !== null);
    assert.deepEqual(geom.hinge, { x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(geom.k - 0.25) <= 1e-15);
    assert.ok(Math.abs(geom.alpha - 0.24) <= 1e-15);
    assert.ok(Math.abs(geom.beta) <= 1e-15);
    assert.ok(Math.abs(geom.span - 0.24) <= 1e-15);
    assert.ok(Math.abs(geom.phase) <= 1e-15);

    const prepared = prepareHingedArmSpan(chain);
    assert.equal(prepared.valid, true);
    assert.ok(prepared.geometry !== null);
  });

  test("rejects sub-micrometre segments, degenerate hinges, and collinear hinge/effector offsets", (): void => {
    assert.equal(
      readHingedArmSpan({
        midOffset: { x: 0, y: 0, z: 0.3 },
        midRest: IDENTITY,
        endOffset: { x: 0, y: 0, z: 0.4 },
        hinge: { x: 0, y: 0, z: 0 },
      }),
      null,
    );
    // Hinge collinear with endOffset produces zero swing radius -> cannot change span!
    assert.equal(
      readHingedArmSpan({
        midOffset: { x: 0, y: 0, z: 0.3 },
        midRest: IDENTITY,
        endOffset: { x: 0, y: 0, z: 0.4 },
        hinge: { x: 0, y: 0, z: 1 },
      }),
      null,
    );
    const shortSeg = prepareHingedArmSpan({
      midOffset: { x: 0, y: 0, z: 1e-7 },
      midRest: IDENTITY,
      endOffset: { x: 0, y: 0, z: 0.4 },
      hinge: { x: 1, y: 0, z: 0 },
    });
    assert.equal(shortSeg.valid, false);
    assert.equal(shortSeg.geometry, null);
  });
});
