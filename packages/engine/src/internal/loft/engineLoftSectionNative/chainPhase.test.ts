import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { chainPhase } from "./chainPhase";
import { need } from "./need";
import { reader } from "./types/reader";
import { valued } from "./valued";

const E: number = Math.SQRT2 - 1;

describe("chainPhase", () => {
  test("reads a zero-touch chain's tangent along increasing phase", () => {
    const read: (phi: number) => IAutoMovieLoftSectionPhase = chainPhase(
      reader(
        need(
          valued({
            extents: [5, 5, 5, 5],
            shoulders: [E, E, E, E],
            touch: [0, 0, 0, 0],
          }),
        ),
      ),
    );
    for (const phi of [0.4, 2.2, 3.8]) {
      const out: IAutoMovieLoftSectionPhase = read(phi);
      assert.ok(Math.abs(out.t[0]! + 5 * Math.sin(phi)) < 1e-8, `${phi}`);
      assert.ok(Math.abs(out.t[1]! - 5 * Math.cos(phi)) < 1e-8, `${phi}`);
    }
  });
});
