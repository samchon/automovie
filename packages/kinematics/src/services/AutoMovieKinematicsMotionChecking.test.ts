import type { IAutoMovieStagedMotion, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionChecking } from "./AutoMovieKinematicsMotionChecking";

describe("The form of a motion", (): void => {
  const check = (motion: IAutoMovieStagedMotion): IAutoMovieStagingResult<IAutoMovieStagedMotion> => AutoMovieKinematicsMotionChecking.check({ motion });

  test("a written motion is whole", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 2));
      assert.equal(acceptStaged(check(motion)), motion);
    }
  });

  test("a part that is cut or points at nothing is damaged", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 2));
    const faults: readonly IAutoMovieStagedMotion[] = [
      { ...motion, curves: motion.curves.map((curve) => ({ ...curve, coefficients: curve.coefficients.slice(0, -1) })) },
      { ...motion, curves: motion.curves.slice(0, -1) },
      { ...motion, orders: motion.orders.map((order) => ({ ...order, bodies: Int32Array.of(9) })) },
    ];
    for (const fault of faults) assert.equal(refuseStaged(check(fault))[0]?.kind, "damaged");
  });
});
