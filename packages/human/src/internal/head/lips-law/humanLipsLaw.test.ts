import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLipsLawInput } from "./IHumanLipsLawInput";
import type { IHumanLipsLawParams } from "./IHumanLipsLawParams";
import { humanLipsLawLine } from "./humanLipsLawLine";
import { humanLipsLawLower } from "./humanLipsLawLower";
import { humanLipsLawUpper } from "./humanLipsLawUpper";

function syntheticMouth(): IHumanLipsLawInput {
  return {
    width: 48,
    upper: 7,
    lower: 10,
    bow: 0.12,
    fall: 2.5,
  };
}

function syntheticParams(): IHumanLipsLawParams {
  return { crestShare: 0.125 };
}

describe("humanLipsLaw", () => {
  test("satisfies bilateral symmetry, median vermilion heights, and commissure closure", () => {
    const mouth: IHumanLipsLawInput = syntheticMouth();
    const params: IHumanLipsLawParams = syntheticParams();
    const half: number = mouth.width / 2;

    // Median stomion at 0; upper = +upper, lower = -lower.
    assert.ok(nclose(humanLipsLawLine(mouth, 0), 0, 1e-12));
    assert.ok(nclose(humanLipsLawUpper(mouth, 0, params), mouth.upper, 1e-12));
    assert.ok(nclose(humanLipsLawLower(mouth, 0), -mouth.lower, 1e-12));

    // At cheilion (s = +/- half), upper, lower, and fissure line meet at -fall.
    assert.ok(nclose(humanLipsLawLine(mouth, half), -mouth.fall, 1e-12));
    assert.ok(nclose(humanLipsLawUpper(mouth, half, params), -mouth.fall, 1e-12));
    assert.ok(nclose(humanLipsLawLower(mouth, half), -mouth.fall, 1e-12));

    // Even symmetry across median plane for all three curves.
    for (const s of [3, 6, 12, 18, 24]) {
      assert.ok(
        nclose(humanLipsLawLine(mouth, s), humanLipsLawLine(mouth, -s), 1e-12),
      );
      assert.ok(
        nclose(
          humanLipsLawUpper(mouth, s, params),
          humanLipsLawUpper(mouth, -s, params),
          1e-12,
        ),
      );
      assert.ok(
        nclose(
          humanLipsLawLower(mouth, s),
          humanLipsLawLower(mouth, -s),
          1e-12,
        ),
      );
    }
  });

  test("achieves C1 horizontal tangent across the Cupid's bow crest", () => {
    const mouth: IHumanLipsLawInput = { ...syntheticMouth(), fall: 0 };
    const params: IHumanLipsLawParams = syntheticParams();
    const crest: number = params.crestShare * mouth.width;
    const h: number = 1e-5;

    const atCrest: number = humanLipsLawUpper(mouth, crest, params);
    const leftSlope: number =
      (atCrest - humanLipsLawUpper(mouth, crest - h, params)) / h;
    const rightSlope: number =
      (humanLipsLawUpper(mouth, crest + h, params) - atCrest) / h;

    assert.ok(
      nclose(atCrest, mouth.upper * (1 + mouth.bow), 1e-12),
    );
    assert.ok(Math.abs(leftSlope) < 1e-3);
    assert.ok(Math.abs(rightSlope) < 1e-3);
  });

  test("refuses non-positive mouth width, negative vermilion height, or invalid crestShare", () => {
    const mouth: IHumanLipsLawInput = syntheticMouth();

    assert.ok(
      throwsError(() => humanLipsLawLine({ ...mouth, width: 0 }, 0), "positive"),
    );
    assert.ok(
      throwsError(
        () => humanLipsLawUpper({ ...mouth, upper: -1 }, 0),
        "non-negative",
      ),
    );
    assert.ok(
      throwsError(
        () => humanLipsLawLower({ ...mouth, lower: -1 }, 0),
        "non-negative",
      ),
    );
    assert.ok(
      throwsError(
        () => humanLipsLawUpper(mouth, 0, { crestShare: 0.5 }),
        "crestShare",
      ),
    );
  });
});
