import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticStepWorkspace } from "./createQuadraticStepWorkspace";

describe("createQuadraticStepWorkspace", () => {
  test("sizes the KKT right side, cone offset and Hessian scratch", () => {
    const workspace = createQuadraticStepWorkspace({ n: 3, m: 2 } as QuadraticData);
    assert.equal(workspace.rhs.length, 5);
    assert.equal(workspace.offset.length, 2);
    assert.equal(workspace.pair.length, 2);
    assert.equal(workspace.sum.length, 2);
    assert.equal(workspace.normalizedHessian.length, 3);
    assert.equal(workspace.direction.x.length, 3);
    assert.equal(workspace.direction.z.length, 2);
  });
});
