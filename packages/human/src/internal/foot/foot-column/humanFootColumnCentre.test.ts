import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFootFrameOf } from "../foot-frame/humanFootFrameOf";
import { humanFootColumnCentre } from "./humanFootColumnCentre";

const TOLERANCE: number = 1e-9;

describe("humanFootColumnCentre", () => {
  const frame: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({ length: 260, breadth: 100, ankle: 70 });

  test("stands at the height in lateral malleolus heights", () => {
    assert.ok(Math.abs(humanFootColumnCentre("lateral", frame, 1)[1] - 70) <= TOLERANCE);
    assert.ok(Math.abs(humanFootColumnCentre("medial", frame, 0.8)[1] - 56) <= TOLERANCE);
  });

  test("puts the lateral border lateral of the medial one at the same height", () => {
    const lateral: AutoMovieVector3Tuple = humanFootColumnCentre("lateral", frame, 0.9);
    const medial: AutoMovieVector3Tuple = humanFootColumnCentre("medial", frame, 0.9);
    const out: number =
      (lateral[0] - medial[0]) * frame.lateral[0] + (lateral[2] - medial[2]) * frame.lateral[2];
    assert.ok(out > 0, `${out}`);
  });

  test("scales its plan place with the foot's breadth and length", () => {
    const wide: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({ length: 520, breadth: 200, ankle: 70 });
    const small: AutoMovieVector3Tuple = humanFootColumnCentre("medial", frame, 1);
    const large: AutoMovieVector3Tuple = humanFootColumnCentre("medial", wide, 1);
    assert.ok(Math.abs(large[0] - 2 * small[0]) <= TOLERANCE);
    assert.ok(Math.abs(large[2] - 2 * small[2]) <= TOLERANCE);
  });
});
