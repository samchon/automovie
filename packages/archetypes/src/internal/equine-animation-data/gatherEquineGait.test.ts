import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_GAIT_FOLD } from "./EQUINE_GAIT_FOLD";
import { EQUINE_GAIT_LIFT } from "./EQUINE_GAIT_LIFT";
import { EQUINE_GAIT_NOD } from "./EQUINE_GAIT_NOD";
import { EQUINE_GAIT_PHASES } from "./EQUINE_GAIT_PHASES";
import { EQUINE_GAIT_ROWS } from "./EQUINE_GAIT_ROWS";
import { gatherEquineGait } from "./gatherEquineGait";

describe("gatherEquineGait", (): void => {
  test("selects column 0 fold and lift for walk and omits change when absent", (): void => {
    const walk = gatherEquineGait("walk", "support");
    assert.equal(walk.rows, EQUINE_GAIT_ROWS.walk);
    assert.equal(walk.phases, EQUINE_GAIT_PHASES.walk);
    assert.equal(walk.change, undefined);
    assert.equal(walk.nod.timing, "support");
    assert.equal(walk.nod.range, EQUINE_GAIT_NOD.walk);
    assert.deepEqual(walk.fold, { fore: EQUINE_GAIT_FOLD.fore[0], hind: EQUINE_GAIT_FOLD.hind[0] });
    assert.deepEqual(walk.lift, { fore: EQUINE_GAIT_LIFT.fore[0], hind: EQUINE_GAIT_LIFT.hind[0] });
  });

  test("selects column 1 fold and lift for faster gaits and preserves an authored change rule", (): void => {
    const change = { type: "froude", froude: 0.35 } as const;
    for (const gait of ["trot", "canter", "gallop"] as const) {
      const gathered = gatherEquineGait(gait, "lead", change);
      assert.deepEqual(gathered.change, change);
      assert.deepEqual(gathered.fold, { fore: EQUINE_GAIT_FOLD.fore[1], hind: EQUINE_GAIT_FOLD.hind[1] });
      assert.deepEqual(gathered.lift, { fore: EQUINE_GAIT_LIFT.fore[1], hind: EQUINE_GAIT_LIFT.hind[1] });
    }
  });
});
