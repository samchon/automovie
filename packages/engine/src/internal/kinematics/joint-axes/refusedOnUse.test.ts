import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refusedOnUse } from "./refusedOnUse";

const VALID = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 0, y: 1, z: 0 },
};

describe("refusedOnUse", () => {
  test("prepares valid or absent axes at once", () => {
    for (const axes of [VALID, undefined])
      assert.equal(
        refusedOnUse(axes, "p", () => "ready", () => "refused"),
        "ready",
      );
  });

  test("hands back a refusal that throws the first issue only when called", () => {
    let prepared: number = 0;
    const refuse = refusedOnUse<() => never>(
      { ...VALID, twist: { x: 0, y: 0, z: 0 } },
      "p",
      () => {
        ++prepared;
        return (): never => {
          throw new Error("unexpected");
        };
      },
      (refusal: () => never) => refusal,
    );
    assert.equal(prepared, 0);
    assert.throws(
      refuse,
      (error: unknown) =>
        error instanceof Error && error.message.startsWith("p.twist "),
    );
  });
});
