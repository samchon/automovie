import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { AutoMovieEngineEllipticFunctions } from "../../math/AutoMovieEngineEllipticFunctions";
import { resolveSwingEndpointPhase } from "./resolveSwingEndpointPhase";

describe("resolveSwingEndpointPhase", () => {
  test("inverts sn = sin at parameter zero within half the film angle", () => {
    const u: number = resolveSwingEndpointPhase(1, 0, 0.5, AutoMovieEngineEllipticFunctions.prepareJacobi(0));
    assert.ok(nclose(u, Math.PI / 6, 5e-4));
  });

  test("lands sn on its target at a positive parameter", () => {
    const jacobi = AutoMovieEngineEllipticFunctions.prepareJacobi(0.7);
    const u: number = resolveSwingEndpointPhase(2, 0.7, 0.8, jacobi);
    // dθ/du = 2 k cn / ... ≤ 2, so a phase within 2.5e-4 bounds the angle by the refinement.
    assert.ok(nclose(jacobi(u).sn, 0.8, 5e-4));
    assert.ok(u > 0 && u < AutoMovieEngineEllipticFunctions.firstKind(0.3));
  });
});
