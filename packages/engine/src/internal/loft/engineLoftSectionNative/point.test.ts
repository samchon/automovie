import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { point } from "./point";

const E: number = Math.SQRT2 - 1;

describe("point", () => {
  for (const [name, touch] of [
    ["four-quarter section", undefined],
    ["chain with zero touch offsets", [0, 0, 0, 0]],
  ] as const)
    test(`reads the circle of equal extents from a ${name}`, () => {
      const read: (phi: number) => [number, number] = point({
        extents: [3, 3, 3, 3],
        shoulders: [E, E, E, E],
        ...(touch === undefined ? {} : { touch: [...touch] }),
      });
      for (const phi of [0.1, 1.7, 3.3, 4.9]) {
        const [x, z] = read(phi);
        assert.ok(Math.abs(x - 3 * Math.cos(phi)) < 1e-9, `${phi}`);
        assert.ok(Math.abs(z - 3 * Math.sin(phi)) < 1e-9, `${phi}`);
      }
    });
});
