import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { soundSeed } from "./soundSeed";

// 32-bit FNV-1a; vectors from Fowler, Noll and Vo's reference test suite.
describe("soundSeed", (): void => {
  test("matches the FNV-1a 32-bit reference vectors", (): void => {
    assert.equal(soundSeed(""), 0x811c9dc5);
    assert.equal(soundSeed("a"), 0xe40c292c);
    assert.equal(soundSeed("foobar"), 0xbf9cf968);
  });

  test("returns an unsigned 32-bit integer", (): void => {
    const seed: number = soundSeed("0:shot:event|12");
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32);
  });
});
