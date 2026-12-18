import { nclose } from "@automovie/config";
import type { IAutoMovieModelShapeTorus } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureModelTorusSegment } from "./measureModelTorusSegment";
import { formModelTorus } from "./formModelTorus";

describe("measureModelTorusSegment", () => {
  it("is as long as the bars the ring is made of", () => {
    for (const more of [
      { segments: 12 },
      { segments: 12, radii: "face" },
      { segments: 3, arc: { from: 30, to: 120 } },
      {},
    ] satisfies Partial<IAutoMovieModelShapeTorus>[]) {
      const shape: IAutoMovieModelShapeTorus = {
        type: "torus",
        radius: 0.104,
        tube: 0.014,
        ...more,
      };
      for (const { geometry } of formModelTorus(shape))
        assert.ok(
          nclose(
            measureModelTorusSegment(shape),
            (geometry as { shape: { height: number } }).shape.height,
            1e-12,
          ),
        );
    }
  });

  it("goes round a hexagon of unit sides", () => {
    const hexagon = measureModelTorusSegment({
      type: "torus",
      radius: 1,
      tube: 0.1,
      sides: 8,
      segments: 6,
    });
    assert.ok(nclose(hexagon, 1, 1e-12));
  });
});
