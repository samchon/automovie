import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_PACK_CARGO } from "./EQUINE_PACK_CARGO";
import { EQUINE_PACK_MULE } from "./EQUINE_PACK_MULE";
import { saddleEquinePack } from "./saddleEquinePack";

describe("saddleEquinePack", (): void => {
  test("carries the reference mule's cargo at the mule's own withers", (): void => {
    const pack = saddleEquinePack(EQUINE_PACK_MULE);
    assert.ok(Math.abs(pack.along - EQUINE_PACK_CARGO.along) <= 1e-12);
    assert.ok(Math.abs(pack.across - EQUINE_PACK_CARGO.across) <= 1e-12);
    assert.ok(Math.abs(pack.mass - EQUINE_PACK_CARGO.mass) <= 1e-9);
    assert.ok(Math.abs(pack.rigged - EQUINE_PACK_CARGO.rigged) <= 1e-9);
  });

  test("scales lengths with the withers and masses with its cube", (): void => {
    const small = saddleEquinePack(EQUINE_PACK_MULE / 2);
    const large = saddleEquinePack(EQUINE_PACK_MULE * 1.5);
    assert.ok(Math.abs(large.along / small.along - 3) <= 1e-12);
    assert.ok(Math.abs(large.across / small.across - 3) <= 1e-12);
    assert.ok(Math.abs(large.mass / small.mass - 27) <= 1e-9);
    assert.ok(Math.abs(large.rigged / small.rigged - 27) <= 1e-9);
  });
});
