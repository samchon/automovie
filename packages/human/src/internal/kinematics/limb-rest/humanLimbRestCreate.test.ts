import type { AutoMovieVector3Tuple, IAutoMovieHumanBodySources, IAutoMovieHumanLimbRest } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanBodyAnatomySexOf } from "../../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanLimbRestCreate } from "./humanLimbRestCreate";

const ORIGINAL: IAutoMovieHumanBodySources.IOriginal = humanBodyLawPrepareSources(M_AVERAGE.params);

// A left shoulder datum: the glenohumeral centre 40 mm below and medial of the acromion.
const SHOULDER: IAutoMovieHumanLimbRest.IShoulder = {
  glenohumeral: [0, 1400, 170],
  shoulder: [0, 1440, 190],
};

function create(calls: { shoulder: number }): IAutoMovieHumanLimbRest.IOutput {
  return humanLimbRestCreate({
    stature: ORIGINAL.stature,
    arms: ORIGINAL.limbs.arms,
    feet: ORIGINAL.limbs.feet,
    legs: ORIGINAL.limbs.legs,
    sex: humanBodyAnatomySexOf(M_AVERAGE.params),
    diagnostics: [],
    hipForward: ORIGINAL.frame.perineum,
    shoulder: (): IAutoMovieHumanLimbRest.IShoulder => {
      calls.shoulder++;
      return SHOULDER;
    },
  });
}

const mirrored = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean =>
  a[0] === b[0] && a[1] === b[1] && a[2] === -b[2];

describe("humanLimbRestCreate", () => {
  test("reads one side once and returns the same record again", () => {
    const calls = { shoulder: 0 };
    const rest = create(calls);
    assert.strictEqual(rest.arm("left"), rest.arm("left"));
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
    const [left, right] = [rest.arm("left"), rest.arm("right")];
    assert.ok(mirrored(left.bones.shoulder, right.bones.shoulder));
    assert.ok(mirrored(left.bones.elbow, right.bones.elbow));
    assert.ok(mirrored(left.bones.wrist, right.bones.wrist));
    const [hip, other] = [rest.leg("left"), rest.leg("right")];
    assert.ok(mirrored(hip.hip, other.hip));
    assert.ok(mirrored(hip.knee, other.knee));
    assert.ok(mirrored(hip.ankle, other.ankle));
  });

  test("hangs the arm from the given glenohumeral centre and carries the acromion's height above it", () => {
    const arm = create({ shoulder: 0 }).arm("left");
    assert.deepEqual(arm.bones.shoulder, SHOULDER.glenohumeral);
    assert.equal(arm.projection, SHOULDER.shoulder[1] - SHOULDER.glenohumeral[1]);
    assert.ok(arm.bones.elbow[1] < arm.bones.shoulder[1] && arm.bones.wrist[1] < arm.bones.elbow[1]);
  });

  test("stands the leg's hip above its knee and its knee above its ankle", () => {
    const leg = create({ shoulder: 0 }).leg("left");
    assert.ok(leg.hip[1] > leg.knee[1] && leg.knee[1] > leg.ankle[1]);
    assert.deepEqual(leg.shift, [leg.ankle[0], leg.ankle[2]]);
  });
});
