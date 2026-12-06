import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { decodePhysicalPlaybackRecords } from "./decodePhysicalPlaybackRecords";

describe("decodePhysicalPlaybackRecords", () => {
  it("decodes little-endian fields in stored order across a padded stride", () => {
    const stride: number = 13 * 8 + 8;
    const view: DataView = new DataView(new ArrayBuffer(8 + 2 * stride));
    for (let index: number = 0; index < 2; index++)
      for (let field: number = 0; field < 13; field++)
        view.setFloat64(8 + index * stride + field * 8, index * 100 + field, true);
    const records: Float64Array = decodePhysicalPlaybackRecords(view, 8, stride, 2);
    assert.equal(records.length, 26);
    assert.equal(records[0], 0);
    assert.equal(records[12], 12);
    assert.equal(records[13], 100);
    assert.equal(records[25], 112);
  });

  it("keeps signed zero and extreme binary64 values bit for bit", () => {
    const values: number[] = [
      -0,
      Number.MIN_VALUE,
      -Number.MAX_VALUE,
      2 ** -1074,
      0.1,
      -0,
      1,
      Infinity,
      -Infinity,
      0,
      1e308,
      -1e-308,
      3,
    ];
    const view: DataView = new DataView(new ArrayBuffer(13 * 8));
    for (const [field, value] of values.entries())
      view.setFloat64(field * 8, value, true);
    const records: Float64Array = decodePhysicalPlaybackRecords(view, 0, 13 * 8, 1);
    for (const [field, value] of values.entries())
      assert.ok(Object.is(records[field], value), `field ${field}`);
  });

  it("reads no byte when a segment stores no record", () => {
    const view: DataView = new DataView(new ArrayBuffer(0));
    assert.equal(decodePhysicalPlaybackRecords(view, 0, 13 * 8, 0).length, 0);
  });
});
