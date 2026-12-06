import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { chainPoint } from "./chainPoint";
import { need } from "./need";
import { section } from "./section";
import { valued } from "./valued";

const E: number = Math.SQRT2 - 1;

describe("chainPoint", () => {
  test("reads the arc point of a zero-touch chain on the circle", () => {
    const read: (phi: number) => [number, number] = chainPoint(
      section(
        need(
          valued({
            extents: [5, 5, 5, 5],
            shoulders: [E, E, E, E],
            touch: [0, 0, 0, 0],
          }),
        ),
      ),
    );
    for (const phi of [0, 1.2, 2.9, 4.7]) {
      const [x, z] = read(phi);
      assert.ok(Math.abs(x - 5 * Math.cos(phi)) < 1e-9, `${phi}`);
      assert.ok(Math.abs(z - 5 * Math.sin(phi)) < 1e-9, `${phi}`);
    }
  });
});
