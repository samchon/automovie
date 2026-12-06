import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareShankTilt } from "./prepareShankTilt";

describe("prepareShankTilt", (): void => {
  const thigh: number = 0.45;
  const shank: number = 0.42;
  const tilt = prepareShankTilt({ measure: { thigh, shank } });
  const hip: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The hip-to-ankle separation at 90 percent of the leg's length.
  const separation: number = 0.9 * (thigh + shank);
  const ankle: IAutoMovieVector3 = { x: 0, y: 1 - separation, z: 0 };
  // The law of cosines at the ankle, degrees.
  const lean: number =
    (Math.acos(
      (shank * shank + separation * separation - thigh * thigh) /
        (2 * shank * separation),
    ) *
      180) /
    Math.PI;

  test("reads no lean for a straight leg", (): void => {
    // Near 1, acos turns a rounding e of its argument into √(2e) radians, about 1e-6°.
    assert.ok(
      nclose(tilt(hip, { x: 0, y: 1 - thigh - shank, z: 0 }, { x: 0, y: 0, z: 1 }), 0, 1e-5),
    );
  });

  test("reads the leg triangle's lean at the ankle for a bent knee", (): void => {
    assert.ok(nclose(tilt(hip, ankle, { x: 0, y: 0, z: 1 }), lean, 1e-9));
  });

  test("bends the knee ahead of a reversed facing by the same angle", (): void => {
    assert.ok(nclose(tilt(hip, ankle, { x: 0, y: 0, z: -1 }), lean, 1e-9));
  });
});
