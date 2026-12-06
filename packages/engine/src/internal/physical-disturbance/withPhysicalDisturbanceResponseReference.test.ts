import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withPhysicalDisturbanceResponseReference } from "./withPhysicalDisturbanceResponseReference";

describe("withPhysicalDisturbanceResponseReference", () => {
  test("follows the new reference through the support and keeps the rest", () => {
    const motion = { followed: true };
    const seen: AutoMovieEnginePhysicalDisturbanceForm.IReference[] = [];
    const scope = {
      t: 0.5,
      motion: { followed: false },
      support: {
        follow: (reference: AutoMovieEnginePhysicalDisturbanceForm.IReference) => {
          seen.push(reference);
          return motion;
        },
      },
    } as unknown as AutoMovieEnginePhysicalDisturbanceResponse.IResponse;
    const reference: AutoMovieEnginePhysicalDisturbanceForm.IReference = [];
    const out = withPhysicalDisturbanceResponseReference(scope, reference);
    assert.equal(out.motion as unknown, motion);
    assert.equal(out.t, 0.5);
    assert.equal(out.support, scope.support);
    assert.deepEqual(seen, [reference]);
    assert.notEqual(out, scope);
  });
});
