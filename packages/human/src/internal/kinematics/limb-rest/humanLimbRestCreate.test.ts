import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodySources, IAutoMovieHumanLimbRest } from "@automovie/interface";

import { AutoMovieHumanLegBones } from "../../../generation/anatomy/AutoMovieHumanLegBones";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanBodyAnatomySexOf } from "../../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanLimbRestCreate } from "./humanLimbRestCreate";

const ORIGINAL: IAutoMovieHumanBodySources.IOriginal = humanBodyLawPrepareSources(M_AVERAGE.params);

// A left shoulder datum: the glenohumeral centre 40 mm below and medial of the acromion.
const SHOULDER: IAutoMovieHumanLimbRest.IShoulder = {
  glenohumeral: [0, 1400, 170],
  shoulder: [0, 1440, 190],
};

function create(calls: { shoulder: number }): IAutoMovieHumanLimbRest.IAdmittedOutput {
  return humanLimbRestCreate({
    stature: ORIGINAL.stature,
    arms: ORIGINAL.limbs.arms,
    feet: ORIGINAL.limbs.feet,
    legs: ORIGINAL.limbs.legs,
    sex: humanBodyAnatomySexOf(M_AVERAGE.params),
    diagnostics: [],
    shoulder: () => {
      calls.shoulder++;
      return { success: true, value: SHOULDER };
    },
  });
}

const mirrored = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean =>
  a[0] === b[0] && a[1] === b[1] && a[2] === -b[2];

describe("humanLimbRestCreate", () => {
  test("reads one side once and returns the same record again", () => {
    const calls = { shoulder: 0 };
    const rest = create(calls);
    assert.strictEqual(rest.arm("left").value, rest.arm("left").value);
    assert.strictEqual(rest.leg("right"), rest.leg("right"));
    assert.equal(calls.shoulder, 1);
  });

  test("asks for the shoulder only when an arm is read", () => {
    const calls = { shoulder: 0 };
    create(calls).leg("left");
    assert.equal(calls.shoulder, 0);
  });

  test("reflects the right side's joints across the median plane", () => {
    const rest = create({ shoulder: 0 });
    const [left, right] = [rest.arm("left").value, rest.arm("right").value];
    assert.ok(mirrored(left.bones.shoulder, right.bones.shoulder));
    assert.ok(mirrored(left.bones.elbow, right.bones.elbow));
    assert.ok(mirrored(left.bones.wrist, right.bones.wrist));
    const [hip, other] = [rest.leg("left"), rest.leg("right")];
    assert.ok(mirrored(hip.hip, other.hip));
    assert.ok(mirrored(hip.knee, other.knee));
    assert.ok(mirrored(hip.ankle, other.ankle));
  });

  test("hangs the elbow below the shoulder and the wrist below the elbow", () => {
    const arm = create({ shoulder: 0 }).arm("left").value;
    assert.ok(arm.bones.elbow[1] < arm.bones.shoulder[1] && arm.bones.wrist[1] < arm.bones.elbow[1]);
  });

  test("both elbow planes face forward with clearance below and outside the shoulder", () => {
    const rest = create({ shoulder: 0 });
    for (const side of ["left", "right"] as const) {
      const { bones: { shoulder, elbow, wrist }, hand } = rest.arm(side).value;
      const upper = elbow.map((v, i) => v - shoulder[i]!);
      const lower = wrist.map((v, i) => v - elbow[i]!);
      const dot = upper.reduce((s, v, i) => s + v * lower[i]!, 0);
      const projection = dot / Math.hypot(...upper) ** 2;
      const flexion = lower.map((v, i) => v - projection * upper[i]!);
      assert.ok(upper[1]! < 0 && (side === "left" ? upper[2]! > 0 : upper[2]! < 0));
      assert.ok(dot > 0 && flexion[0]! > 0);
      // Roundoff when subtracting projected vectors in millimetres.
      assert.ok(Math.hypot(flexion[1]!, flexion[2]!) <= 1e-10);
      // A straight wrist keeps metacarpal III on the elbow-to-wrist line
      // and the radial side forward, with the palms facing each other.
      const metacarpal = hand.knuckle.map((v, i) => v - wrist[i]!);
      const length = Math.hypot(...metacarpal);
      assert.ok(length > 0 && hand.frame.across[0] > 0);
      assert.ok(side === "left" ? hand.frame.palmar[2] < 0 : hand.frame.palmar[2] > 0);
      assert.ok(Math.hypot(...metacarpal.map((v, i) =>
        v - length * lower[i]! / Math.hypot(...lower),
      )) <= 1e-10);
    }
  });

  test("stands the leg's hip above its knee and its knee above its ankle", () => {
    const leg = create({ shoulder: 0 }).leg("left");
    assert.ok(leg.hip[1] > leg.knee[1] && leg.knee[1] > leg.ankle[1]);
  });

  test("stands both hips at an observed forward place, else at the measured one", () => {
    const measured = create({ shoulder: 0 });
    assert.equal(measured.leg("left").hip[0], AutoMovieHumanLegBones.FORWARD * ORIGINAL.stature);
    const observed = humanLimbRestCreate({
      stature: ORIGINAL.stature,
      arms: ORIGINAL.limbs.arms,
      feet: ORIGINAL.limbs.feet,
      legs: ORIGINAL.limbs.legs,
      sex: humanBodyAnatomySexOf(M_AVERAGE.params),
      diagnostics: [],
      hipForward: 25,
      shoulder: () => ({ success: true, value: SHOULDER }),
    });
    for (const side of ["left", "right"] as const) {
      assert.equal(observed.leg(side).hip[0], 25);
      assert.equal(observed.leg(side).hip[1], measured.leg(side).hip[1]);
    }
  });
});
