import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { admittedFall } from "./admittedFall";
import { STEP } from "./STEP";

/** A frame tagged with its fall in its x position. */
function atFall(degrees: number): IAutoMovieRigidTransform {
  return { position: { x: degrees, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const FROM: IAutoMovieRigidTransform = atFall(-1);

describe("admittedFall", () => {
  test("keeps the preferred fall when it is admitted", () => {
    assert.equal(admittedFall(FROM, 40, atFall, () => true), 40);
  });

  test("descends by the step to the first admitted fall", () => {
    const tried: number[] = [];
    const fall: number | undefined = admittedFall(FROM, 4.5, atFall, (from, to) => {
      assert.equal(from, FROM);
      tried.push(to.position.x);
      return to.position.x <= 2.5;
    });
    assert.equal(fall, 4.5 - 2 * STEP);
    assert.deepEqual(tried, [4.5, 4.5 - STEP, 4.5 - 2 * STEP]);
  });

  test("tries no fall at all last and refuses when nothing is admitted", () => {
    const tried: number[] = [];
    const fall: number | undefined = admittedFall(FROM, 1.5, atFall, (_, to) => {
      tried.push(to.position.x);
      return false;
    });
    assert.equal(fall, undefined);
    assert.deepEqual(tried, [1.5, 0.5, 0]);
  });
});
