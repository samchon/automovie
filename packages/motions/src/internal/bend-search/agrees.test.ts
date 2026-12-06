import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { agrees } from "./agrees";

describe("agrees", () => {
  const constant = (a: number) => ({ a, b: 0, c: 0 });
  const radians = (degrees: number): number => (degrees * Math.PI) / 180;

  test("agrees with a middle angle read through its sine, within a millionth of a percent", () => {
    const read = { type: "middle", sine: constant(0.5) } as const;
    assert.equal(agrees(read, 0, 30), true);
    assert.equal(agrees(read, 0, 30.001), false);
  });

  test("reads the middle sine at the swivel", () => {
    const read = { type: "middle", sine: { a: 0, b: 0, c: 0.5 } } as const;
    assert.equal(agrees(read, 90, 30), true);
    assert.equal(agrees(read, 0, 0), true);
    assert.equal(agrees(read, 0, 30), false);
  });

  test("refuses a middle sine at the edge of the arc", () => {
    assert.equal(agrees({ type: "middle", sine: constant(1) }, 0, 90), false);
  });

  test("agrees with an outer angle read through its turned atan, a full turn apart", () => {
    const x = constant(Math.cos(radians(40)));
    const y = constant(Math.sin(radians(40)));
    assert.equal(agrees({ type: "outer", x, y, turn: 1 }, 0, 40), true);
    assert.equal(agrees({ type: "outer", x, y, turn: 1 }, 0, 400), true);
    assert.equal(agrees({ type: "outer", x, y, turn: -1 }, 0, -40), true);
    assert.equal(agrees({ type: "outer", x, y, turn: -1 }, 0, 40), false);
  });

  test("refuses an outer angle with no direction to read", () => {
    assert.equal(agrees({ type: "outer", x: constant(0), y: constant(0), turn: 1 }, 0, 0), false);
  });
});
