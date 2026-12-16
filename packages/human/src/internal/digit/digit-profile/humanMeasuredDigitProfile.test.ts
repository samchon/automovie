import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieHumanDigitJointRelief,
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanDigitSpan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanDigitProfile } from "../../../generation/digit/AutoMovieHumanDigitProfile";
import { AutoMovieHumanDigitSpan } from "../../../generation/digit/AutoMovieHumanDigitSpan";
import { AutoMovieHumanFootToeTaper } from "../../../generation/foot/toe/AutoMovieHumanFootToeTaper";
import { humanDigitJointReliefHeight } from "../digit-joint-relief/humanDigitJointReliefHeight";
import { humanDigitJointReliefSlope } from "../digit-joint-relief/humanDigitJointReliefSlope";

const SECTIONS: IAutoMovieHumanDigitSpan.Knots = [
  { width: 8, palmar: 6, dorsal: 4 },
  { width: 6, palmar: 3, dorsal: 4 },
  { width: 5, palmar: 1, dorsal: 3 },
  { width: 2, palmar: 4, dorsal: 2 },
];

test("observed sections preserve independent calipers and continuous slopes in arc length", (): void => {
  const at: IAutoMovieHumanDigitProfile.SpanResult =
    AutoMovieHumanDigitProfile.span([16, 5], [0, 12, 18, 22], SECTIONS);
  // Width doubled, total depth unchanged. Width drops exactly 1/3 mm per mm
  // through the first two bones. Palmar depth turns at the third station.
  assert.deepEqual(at(0), [16, 6, 4]);
  assert.deepEqual(at(12), [12, 3, 4]);
  assert.deepEqual(at(18), [10, 1, 3]);
  assert.deepEqual(at(22), [4, 4, 2]);
  for (const delta of [-0.001, 0.001]) {
    // One-sided differences on cubics have first-order truncation error.
    assert.ok(nclose((at(12 + delta)[0] - 12) / delta, -1 / 3, 0.0001));
    assert.ok(at(18 + delta)[1] >= 1);
  }
  assert.ok(throwsError(() => AutoMovieHumanDigitProfile.span(
    [16, 5], [0, 12, 12, 22], SECTIONS,
  ), "increasing"));
  assert.ok(throwsError(() => AutoMovieHumanDigitProfile.span(
    [16, 5], [0, 12, 18, 22],
    [SECTIONS[0], SECTIONS[1], SECTIONS[2], { ...SECTIONS[3], width: NaN }],
  ), "finite"));
});

test("normalized bone coordinates meet at the same calibrated joint on both sides", (): void => {
  const input: IAutoMovieHumanDigitSpan.IInput = {
    knots: SECTIONS, root: 8, apex: 1,
  };
  const left: ReturnType<typeof AutoMovieHumanDigitSpan.shape> =
    AutoMovieHumanDigitSpan.shape(input, "proximal", 1);
  assert.deepEqual(left, AutoMovieHumanDigitSpan.shape(input, "middle", 0));
  assert.equal(left.width, 6);
  assert.equal(left.palmar, 3);
  assert.equal(left.dorsal, 4);
});

test("calibrating a distal pad changes only its palmar surface while the nail stays fixed", (): void => {
  const input: IAutoMovieHumanDigitProfile.IInput = {
    base: (): [number, number, number] => [6, 5, 5],
    root: 10, joints: [30, 50], length: 70, cap: 65, softness: 0.5,
    thumb: false, jointReliefShare: 0,
    pulp: { height: 0, length: 0.4, width: 1 },
  };
  const changed: IAutoMovieHumanDigitProfile.IInput = {
    ...input, pulp: { height: 0.2, length: 0.4, width: 1 },
  };
  const a: IAutoMovieHumanDigitProfile.OfResult = AutoMovieHumanDigitProfile.of(input);
  const b: IAutoMovieHumanDigitProfile.OfResult = AutoMovieHumanDigitProfile.of(changed);
  assert.deepEqual(a(30), b(30));
  assert.equal(b(60).width, a(60).width);
  assert.equal(b(60).dorsal, a(60).dorsal);
  assert.ok(nclose(b(60).palmar - a(60).palmar, 1, 8 * Number.EPSILON));
  assert.deepEqual(AutoMovieHumanDigitProfile.nail(input), AutoMovieHumanDigitProfile.nail(changed));
});

test("the hallux skips the absent joint and uses its own plantar and dorsal readings", (): void => {
  const toe: ReturnType<typeof AutoMovieHumanFootToeTaper.prepareTaper> =
    AutoMovieHumanFootToeTaper.prepareTaper(0, 40, 8, SECTIONS);
  assert.equal(toe(20)[0], 5 / 8);
  assert.equal(toe(20)[2], 3 / 4);
  assert.ok(nclose(toe(20)[1], 1 / 6, Number.EPSILON));
  assert.equal(toe(32)[0], 1 / 4);
});

test("joint amplitude changes the displacement and its derivative together", (): void => {
  const j: IAutoMovieHumanDigitJointRelief.IInput = {
    at: 15, radius: 8, half: 4, share: 0.125,
  };
  assert.equal(humanDigitJointReliefHeight(j, 15), 1);
  assert.equal(humanDigitJointReliefHeight({ ...j, share: 0 }, 15), 0);
  assert.equal(humanDigitJointReliefSlope(j, 19), 0);
  const h: number = 1e-4;
  const secant: number = (humanDigitJointReliefHeight(j, 17 + h) -
    humanDigitJointReliefHeight(j, 17 - h)) / (2 * h);
  // The symmetric derivative error is quadratic in the displacement step.
  assert.ok(nclose(humanDigitJointReliefSlope(j, 17), secant, h * h));
  assert.ok(throwsError(() => humanDigitJointReliefHeight({ ...j, share: -1 }, 15), "amplitude"));
});
