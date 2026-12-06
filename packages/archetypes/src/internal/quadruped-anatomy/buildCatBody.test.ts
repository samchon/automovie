import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildCatBody } from "./buildCatBody";
import { CAT_BODY_REFERENCE } from "./CAT_BODY_REFERENCE";

describe("buildCatBody", (): void => {
  test("divides the Poradowski proximal limb lengths by the withers height", (): void => {
    const body = buildCatBody();
    const h: number = CAT_BODY_REFERENCE.withers;
    const [fa, fb] = body.lengths.fore;
    const [ha, hb] = body.lengths.hind;
    for (const [value, measured] of [
      [fa, 0.1039],
      [fb, 0.1007],
      [ha, 0.1127],
      [hb, 0.1165],
    ])
      assert.ok(Math.abs(value - measured / h) < 1e-15);
  });

  test("subtracts the head and neck from the snout-to-S3 length", (): void => {
    // Body control 0.5577 - 0.1258 - 0.07 m over the withers.
    const body = buildCatBody();
    assert.ok(
      Math.abs(body.buttock - (0.5577 - 0.1258 - 0.07) / CAT_BODY_REFERENCE.withers) <
        1e-15,
    );
    // The circular head width is the 23.04 cm tape circumference over π.
    assert.ok(
      Math.abs(body.head.radius - 0.2304 / Math.PI / CAT_BODY_REFERENCE.withers / 2) <
        1e-15,
    );
  });

  test("adds pinna plates of 4 by 2.9 by 0.6 cm in height units", (): void => {
    const ears = buildCatBody().head.ears;
    assert.ok(ears !== undefined);
    const h: number = CAT_BODY_REFERENCE.withers;
    assert.ok(Math.abs(ears.length * h - 0.04) < 1e-15);
    assert.ok(Math.abs(ears.width * h - 0.029) < 1e-15);
    assert.ok(Math.abs(ears.plateThickness * h - 0.006) < 1e-15);
  });

  test("returns an independent profile each call", (): void => {
    const first = buildCatBody();
    const second = buildCatBody();
    assert.deepEqual(first, second);
    assert.notEqual(first.stance.fore, second.stance.fore);
  });
});
