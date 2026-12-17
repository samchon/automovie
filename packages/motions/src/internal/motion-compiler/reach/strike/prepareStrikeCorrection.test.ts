import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareReadPreparedVector } from "../../../prepared-track-sampling/prepareReadPreparedVector";
import type { IStrikeCorrection } from "./IStrikeCorrection";
import { prepareStrikeCorrection } from "./prepareStrikeCorrection";

const CONTACT: number = 0.6;
const THROUGH: number = 0.8;
const BACK: number = 1.2;
const UNITS: readonly IAutoMovieSuperposeMinimumJerk.IUnit[] = [
  { start: 0.2, end: CONTACT, displacement: { x: 0.04, y: 0, z: -0.01 } },
  { start: 0.35, end: CONTACT, displacement: { x: 0.02, y: 0.03, z: 0 } },
];
const TOTAL: IAutoMovieVector3 = { x: 0.06, y: 0.03, z: -0.01 };

/** A drive at one velocity, cut where a strike cuts it. */
const DRIVE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, CONTACT, THROUGH, BACK],
  width: 3,
  degree: 5,
  coefficients: [0, CONTACT, THROUGH].flatMap((from): number[] => [
    ...[from, 1, 0, 0, 0, 0],
    ...[1.2, 0, 0, 0, 0, 0],
    ...[-2 * from, -2, 0, 0, 0, 0],
  ]),
};

describe("prepareStrikeCorrection", () => {
  const correction: IStrikeCorrection = prepareStrikeCorrection(
    UNITS,
    THROUGH,
    BACK,
  );

  test("the strike keeps its line until the first correction starts", () => {
    near(correction.at(0), { x: 0, y: 0, z: 0 });
    near(correction.at(0.2), { x: 0, y: 0, z: 0 });
  });

  test("the contact is moved by every observed change together", () => {
    near(correction.at(CONTACT), TOTAL);
    near(correction.at(THROUGH), TOTAL);
  });

  test("the limb comes back to where the body holds it", () => {
    near(correction.at(BACK), { x: 0, y: 0, z: 0 });
  });

  test("the played path is the drive and the corrections at every second", () => {
    const drive: (t: number) => IAutoMovieVector3 =
      prepareReadPreparedVector(DRIVE);
    const played: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
      correction.add(DRIVE),
    );
    for (let t: number = 0; t <= BACK; t += BACK / 97)
      near(played(t), AutoMovieCoreVector3.add(drive(t), correction.at(t)));
  });

  function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
    const gap: number = AutoMovieCoreVector3.distance(actual, expected);
    assert.ok(gap < 1e-9, `${gap} m away`);
  }
});
