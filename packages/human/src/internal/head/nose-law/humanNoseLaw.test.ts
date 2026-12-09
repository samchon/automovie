import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanNoseLawInput } from "./IHumanNoseLawInput";
import { humanNoseLawOutline } from "./humanNoseLawOutline";
import { humanNoseLawTip } from "./humanNoseLawTip";

describe("humanNoseLaw", () => {
  test("closes the exact Euclidean triangle for pronasale from height, protrusion, and bridge", () => {
    // 3-4-5 right triangle rotated: subnasale=(0,0), nasion=(50,0), pronasale=(18, 24)
    // protrusion = sqrt(18^2 + 24^2) = 30, bridge = sqrt(32^2 + 24^2) = 40.
    const nose: IHumanNoseLawInput = {
      height: 50,
      protrusion: 30,
      bridge: 40,
    };
    const [station, ahead]: [number, number] = humanNoseLawTip(nose);

    assert.ok(nclose(station, 18, 1e-12));
    assert.ok(nclose(ahead, 24, 1e-12));
    assert.ok(nclose(Math.hypot(station, ahead), nose.protrusion, 1e-12));
    assert.ok(
      nclose(Math.hypot(nose.height - station, ahead), nose.bridge, 1e-12),
    );

    // Outline vanishes at subnasale and nasion and peaks linearly at pronasale.
    assert.strictEqual(humanNoseLawOutline(nose, 0), 0);
    assert.strictEqual(humanNoseLawOutline(nose, nose.height), 0);
    assert.ok(nclose(humanNoseLawOutline(nose, station), ahead, 1e-12));
    assert.ok(nclose(humanNoseLawOutline(nose, station / 2), ahead / 2, 1e-12));
    assert.ok(
      nclose(
        humanNoseLawOutline(nose, (station + nose.height) / 2),
        ahead / 2,
        1e-12,
      ),
    );
  });

  test("refuses non-positive dimensions or violated triangle inequality", () => {
    assert.ok(
      throwsError(
        () => humanNoseLawTip({ height: 0, protrusion: 20, bridge: 40 }),
        "positive",
      ),
    );
    assert.ok(
      throwsError(
        () => humanNoseLawTip({ height: 50, protrusion: 10, bridge: 30 }),
        "triangle",
      ),
    );
  });
});
