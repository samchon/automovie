import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepare } from "./prepare";

describe("prepare", () => {
  test("tags an impulse's site and keeps the rest of it", () => {
    const impulse = { kind: "impulse" as const, subject: "a", at: "mouth" as const, time: 1.5, impulse: { x: 3, y: 0, z: 0 } };
    assert.deepEqual(prepare(impulse), { ...impulse, at: { type: "region", region: "mouth" } });
  });

  test("tags a sustained force's site and value and keeps its span", () => {
    const point = { x: 0, y: 0.05, z: 0 };
    const value = { x: 0, y: -10, z: 0 };
    assert.deepEqual(prepare({ kind: "sustained", subject: "b", at: { bone: "head", point }, start: 2, end: 3, force: value }), {
      kind: "sustained",
      subject: "b",
      at: { type: "bone", bone: "head", point },
      start: 2,
      end: 3,
      force: { type: "constant", value },
    });
  });
});
