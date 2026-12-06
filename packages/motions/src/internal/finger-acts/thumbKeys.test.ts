import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IStroke } from "./IStroke";
import { thumbKeys } from "./thumbKeys";

function stroke(side: "left" | "right", n: number): IStroke {
  return {
    side,
    key: { type: "site", site: `key${n}` },
    hover: { type: "site", site: `hover${n}` },
    approach: 0.1,
    dwell: 0.05,
    lift: 0.05,
    approaching: `tap${n}Approach`,
    landed: `tap${n}`,
    released: `tap${n}Released`,
    lifted: `tap${n}Lifted`,
  };
}

describe("thumbKeys", () => {
  const strokes: IStroke[] = [stroke("left", 1), stroke("right", 2), stroke("left", 3)];

  test("keys only the strokes of the given thumb, in stroke order", () => {
    const left = thumbKeys(strokes, "left");
    assert.deepEqual(
      left.map(({ time }) => time),
      ["tap1", "tap1Released", "tap1Lifted", "tap3", "tap3Released", "tap3Lifted"],
    );
    const right = thumbKeys(strokes, "right");
    assert.deepEqual(right.map(({ time }) => time), ["tap2", "tap2Released", "tap2Lifted"]);
    assert.equal(thumbKeys([], "left").length, 0);
  });

  test("holds the pad on its key, frees it at release and hovers it after", () => {
    const [landed, released, lifted] = thumbKeys([stroke("right", 7)], "right");
    assert.deepEqual(landed!.digits, [{ type: "contact", digit: "thumbPad", target: { type: "site", site: "key7" } }]);
    assert.deepEqual(released!.digits, []);
    assert.deepEqual(lifted!.digits, [
      { type: "contact", digit: "thumbPad", target: { type: "site", site: "hover7" }, hold: false },
    ]);
    // Every key is a stop, so the pad rests at each instant.
    assert.ok([landed, released, lifted].every((key) => key!.stop === true));
  });
});
