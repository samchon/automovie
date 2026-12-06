import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { transferJet } from "./transferJet";

function close(actual: [number, number] | null, expected: [number, number]): void {
  assert.ok(actual !== null);
  assert.ok(Math.abs(actual[0] - expected[0]) < 1e-14, `${actual[0]} vs ${expected[0]}`);
  assert.ok(Math.abs(actual[1] - expected[1]) < 1e-14, `${actual[1]} vs ${expected[1]}`);
}

describe("transferJet", () => {
  const angle = { type: "angle" as const, bottom: 0, top: 4 };

  test("is absent outside either domain", () => {
    assert.equal(transferJet(angle, undefined, 5), null);
    assert.equal(transferJet(undefined, angle, -1), null);
  });

  test("reads the station's own inverse jet for an identity source", () => {
    // ds/dx = sqrt(1 * 3), d2s/dx2 = (3 - 1) / 2.
    assert.deepEqual(transferJet(undefined, angle, 1), [Math.sqrt(3), 1]);
  });

  test("is the identity between equal maps", () => {
    assert.deepEqual(transferJet(angle, { ...angle }, 1), [1, 0]);
  });

  test("cancels the shared root of a root source on an angle target", () => {
    // x = sqrt(s) in y = 2 asin(sqrt(s / 4)): dx/dy = sqrt(4 - s) / 2 and
    // d2x/dy2 = -sqrt(s) / 4, which stay finite at the pole s = 0.
    const root = { type: "root" as const, pole: 0, end: "bottom" as const };
    close(transferJet(root, angle, 1), [Math.sqrt(3) / 2, -1 / 4]);
    close(transferJet(root, angle, 0), [1, -0]);
  });

  test("cancels the shared root of an angle source on a root target", () => {
    // dx/dy = 2 / sqrt(4 - s) and d2x/dy2 = 2 sqrt(s) / ((4 - s) sqrt(4 - s)).
    const root = { type: "root" as const, pole: 0, end: "bottom" as const };
    close(transferJet(angle, root, 1), [2 / Math.sqrt(3), 2 / (3 * Math.sqrt(3))]);
    close(transferJet(angle, root, 0), [1, 0]);
  });

  test("cancels the shared bottom or top of two angle maps", () => {
    // Shared bottom 0, target [0, 9]: dx/dy = sqrt((9 - s) / (4 - s)).
    close(transferJet(angle, { type: "angle", bottom: 0, top: 9 }, 1), [
      Math.sqrt(8 / 3),
      5 / (6 * Math.sqrt(3)),
    ]);
    // Shared top 4, target [-5, 4]: dx/dy = sqrt((s + 5) / s) at s = 1.
    close(transferJet(angle, { type: "angle", bottom: -5, top: 4 }, 1), [
      Math.sqrt(6),
      -2.5 * Math.sqrt(3),
    ]);
  });

  test("applies the chain rule between unrelated maps", () => {
    // Root top pole 10 at s = 1: dx/ds = 1/6, d2x/ds2 = 1/108; the angle
    // inverse is [sqrt 3, 1]; so [sqrt 3 / 6, 3 / 108 + 1 / 6].
    close(transferJet({ type: "root", pole: 10, end: "top" }, angle, 1), [
      Math.sqrt(3) / 6,
      3 / 108 + 1 / 6,
    ]);
  });

  test("is absent where the chain rule leaves binary64", () => {
    assert.equal(
      transferJet(
        { type: "root", pole: 0, end: "bottom" },
        { type: "angle", bottom: -1, top: 1 },
        Number.MIN_VALUE,
      ),
      null,
    );
  });
});
