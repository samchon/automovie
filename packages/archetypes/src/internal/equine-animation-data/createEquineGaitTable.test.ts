import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_GAIT_GAITS } from "./EQUINE_GAIT_GAITS";
import { EQUINE_GAIT_REFERENCE } from "./EQUINE_GAIT_REFERENCE";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { createEquineGaitTable } from "./createEquineGaitTable";

describe("createEquineGaitTable", (): void => {
  test("builds the table the single owner stores, entry for entry", (): void => {
    assert.deepEqual(createEquineGaitTable(), EQUINE_GAIT_TABLE);
  });

  test("orders the measured gaits slowest first and keeps the explicit-only gaits out of that order", (): void => {
    const table = createEquineGaitTable();
    assert.deepEqual(table.order, EQUINE_GAIT_GAITS);
    assert.deepEqual(table.explicit, ["passage", "piaffe", "reinBack"]);
    assert.equal(table.backward, "reinBack");
    assert.equal(table.reference, EQUINE_GAIT_REFERENCE);
  });

  test("reduces both collected gaits to one shared clock", (): void => {
    const gaits = createEquineGaitTable().gaits;
    assert.ok(gaits.passage !== undefined && gaits.piaffe !== undefined);
    assert.equal(gaits.passage.rows, gaits.piaffe.rows);
  });
});
