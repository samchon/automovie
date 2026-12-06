import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { prepareMode } from "./prepareMode";

describe("prepareMode", () => {
  const a: IAutoMovieVector3 = { x: 1, y: 5, z: 2 };

  test("converts the frequency to angular frequency", () => {
    const mode = prepareMode({ frequency: 2, damping: 0.3 }, (v: IAutoMovieVector3): number => v.y);
    assert.equal(mode.omega, 4 * Math.PI);
    assert.equal(mode.squared, mode.omega * mode.omega);
    assert.equal(mode.damping, 0.3);
  });

  test("settles a heave mode at −a/ω²", () => {
    const mode = prepareMode({ frequency: 2, damping: 0.3 }, (v: IAutoMovieVector3): number => v.y);
    assert.equal(mode.drive(a), -5);
  });

  test("settles a rotation mode at its gradient in degrees per g", () => {
    const mode = prepareMode({ frequency: 1.2, damping: 0.5 }, (v: IAutoMovieVector3): number => v.z, 3);
    assert.ok(nclose(mode.drive(a) / mode.squared, (3 * 2) / STANDARD_GRAVITY, 1e-15));
  });
});
