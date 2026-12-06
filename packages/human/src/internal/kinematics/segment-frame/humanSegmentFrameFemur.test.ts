import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameFemur } from "./humanSegmentFrameFemur";

const near = (a: IAutoMovieHumanSegmentFrame, b: IAutoMovieHumanSegmentFrame): boolean =>
  [a.origin, ...a.axes].every((v, i: number): boolean =>
    v.every((x: number, k: number): boolean => Math.abs(x - [b.origin, ...b.axes][i]![k]!) <= 1e-12),
  );

describe("humanSegmentFrameFemur", () => {
  test("runs Y from the epicondyles' midpoint to the hip, Z from medial to lateral and X = Y x Z", () => {
    const hip: [number, number, number] = [2, 5, 3];
    assert.ok(
      near(humanSegmentFrameFemur(hip, [2, 1, 1], [2, 1, 5]), {
        origin: hip,
        axes: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
      }),
    );
  });

  test("squares an epicondylar line tilted toward the hip to Y", () => {
    // The lateral epicondyle sits 1 higher than the medial: Z keeps only its square part.
    const frame: IAutoMovieHumanSegmentFrame = humanSegmentFrameFemur([0, 10, 0], [0, 0.5, 2], [0, -0.5, -2]);
    assert.ok(near(frame, { origin: [0, 10, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }));
  });
});
