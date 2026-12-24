import type { IAutoMovieExportOptions } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { captureDelivery } from "./captureDelivery";

test("refuses an animated property without a row by its name", (): void => {
  const property = "opacity" as never;
  const result = captureDelivery({
    entryId: "flag", localStart: 0, localEnd: 1, origin: 0, output: [0, 1], source: null,
    clip: {
      id: "flag", duration: 1, sample: () => [[1]],
      channels: [{ source: ["model", "flag"], path: property, interpolation: "LINEAR", times: [0, 1] }],
    },
  }, [{ type: "node", node: 0, property, entryId: "flag", path: ["flag", "model", "flag", "opacity"] }], 100, {
    budgets: [], limits: { samples: 100, captureBytes: 1e6, outputBytes: 1e6 },
  } as unknown as Omit<IAutoMovieExportOptions, "revision">);
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /"opacity"/u);
});
