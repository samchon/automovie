import type { IAutoMovieLookAt, IAutoMovieSkeleton, IAutoMovieViolationAppendRangeSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateLookAt } from "./validateLookAt";

/** Eyes that flex 10° down and 20° up and twist 30° one way and 40° the other. */
const constraint = { flexion: { min: -20, max: 10 }, abduction: null, twist: { min: -40, max: 30 } };
const rig = (bones: string[]): IAutoMovieSkeleton =>
  ({ id: "rig", bones: bones.map((bone) => ({ bone, parent: null, constraint })) }) as unknown as IAutoMovieSkeleton;

function check(lookAt: object, skeleton: IAutoMovieSkeleton | null): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = {
    push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]),
    range: (path: string, value: number, min: number, max: number): void => {
      if (!(value >= min && value <= max)) items.push([path, value]);
    },
  };
  validateLookAt(lookAt as IAutoMovieLookAt, skeleton, "$l", out as unknown as IAutoMovieViolationAppendRangeSink);
  return items;
}

const look = (over: object): object => ({ type: "bone", horizontalInner: 0, horizontalOuter: 0, verticalDown: 0, verticalUp: 0, ...over });

describe("validateLookAt", (): void => {
  test("an expression look-at turns no bone", (): void => {
    assert.deepEqual(check({ type: "expression", horizontalInner: -1 }, null), []);
  });

  test("ranges within each eye's reach are valid", (): void => {
    // Left outer is +twist (30), left inner −twist (40); the right eye mirrors.
    assert.deepEqual(check(look({ horizontalInner: 30, horizontalOuter: 30, verticalDown: 10, verticalUp: 20 }), rig(["leftEye", "rightEye"])), []);
  });

  test("a turn past one eye's reach is reported per eye and range", (): void => {
    assert.deepEqual(check(look({ horizontalOuter: 35, verticalDown: 11 }), rig(["leftEye", "rightEye"])), [
      ["$l.horizontalOuter", 35],
      ["$l.verticalDown", 11],
      ["$l.verticalDown", 11],
    ]);
  });

  test("a negative range and a missing eye bone are reported", (): void => {
    assert.deepEqual(check(look({ verticalUp: -1 }), rig(["leftEye"])), [
      ["$l.verticalUp", -1],
      ["$l.type", "bone"],
    ]);
  });
});
