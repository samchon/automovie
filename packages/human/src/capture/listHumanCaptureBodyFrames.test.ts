import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import { listHumanCaptureBodyFrames } from "./listHumanCaptureBodyFrames";

test("neutral and oblique close-ups follow the moving views without changing the whole-body cameras", (): void => {
  const matrix: IHumanCaptureBodyFrame[] = listHumanCaptureBodyFrames({ bones: [] }, "matrix");
  const closeups: IHumanCaptureBodyFrame[] = listHumanCaptureBodyFrames({ bones: [] }, "closeups");
  assert.equal(matrix.filter((f: IHumanCaptureBodyFrame): boolean => f.entry.name === "neutral").length, 10);
  const neutral: number = closeups.findIndex((f: IHumanCaptureBodyFrame): boolean => f.entry.name === "neutral");
  assert.ok(neutral > 0);
  for (const region of HUMAN_CAPTURE_BODY_REGIONS)
    for (const view of region.views)
      assert.ok(closeups.some((f: IHumanCaptureBodyFrame): boolean =>
        f.entry.name === "neutral" && f.region === region && f.view.name === view,
      ));
  for (const [region, view] of [["axilla", "below-right"], ["foot", "above-right"], ["elbow", "back-right"], ["knee", "back-right"]]) {
    const index: number = closeups.findIndex((f: IHumanCaptureBodyFrame): boolean => f.region?.name === region && f.view.name === view);
    assert.ok(index > neutral);
    assert.ok(Math.abs(Math.hypot(...closeups[index]!.view.direction)-1)<1e-12);
    assert.ok(closeups[index]!.view.direction[0] < 0);
  }
});
