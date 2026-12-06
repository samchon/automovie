import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gaitEquineGaitedProfile } from "./gaitEquineGaitedProfile";

describe("gaitEquineGaitedProfile", (): void => {
  const rows = [{ speed: 2, stride: 1.6, deviation: 0, stance: 0.5, hindStance: 0.55 }];

  test("leads each hind its lateral fraction ahead of its fore, the fores half a cycle apart", (): void => {
    const gait = gaitEquineGaitedProfile(0.25, rows);
    assert.deepEqual(gait.phases, { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 });
    assert.equal(gait.rows, rows);
  });

  test("keeps the walk's carriage", (): void => {
    const gait = gaitEquineGaitedProfile(0.1, rows);
    const walk = EQUINE_GAIT_TABLE.gaits.walk;
    assert.ok(walk !== undefined);
    assert.deepEqual(gait.bob, walk.bob);
    assert.deepEqual(gait.nod, walk.nod);
    assert.deepEqual(gait.fold, walk.fold);
  });
});
