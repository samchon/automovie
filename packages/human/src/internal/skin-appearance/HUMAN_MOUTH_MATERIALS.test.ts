import type { IAutoMovieColor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MOUTH_MATERIALS } from "./HUMAN_MOUTH_MATERIALS";

test("linear colours of the mouth return the measured CIELAB means", (): void => {
  const measured: Readonly<Record<string, readonly [number, number, number]>> = {
    "human.enamel": [85.3, -1.5, 16.3],
    "human.gingiva": [50.6, 24.2, 15.2],
    "human.tongue": [53.31, 20.63, 7.6],
    // The lining takes the gums' colour.
    "human.mucosa": [50.6, 24.2, 15.2],
  };
  assert.deepEqual(HUMAN_MOUTH_MATERIALS.map(({ id }): string => id), Object.keys(measured));
  for (const { id, baseColor } of HUMAN_MOUTH_MATERIALS) {
    const { r, g, b }: IAutoMovieColor = baseColor;
    // IEC 61966-2-1 primaries over the D65 white.
    const x: number = Math.cbrt((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
    const y: number = Math.cbrt(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z: number = Math.cbrt((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    const lab: number[] = [116 * y - 16, 500 * (x - y), 200 * (y - z)];
    for (const [i, value] of measured[id]!.entries())
      assert.ok(Math.abs(lab[i]! - value) < 0.3, `${id} ${i}: ${lab[i]!}`);
  }
});
