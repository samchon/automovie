import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { prepareBuiltSpaceContainment } from "../built-space-volume/prepareBuiltSpaceContainment";
import { readingAnchor } from "./readingAnchor";

describe("readingAnchor", (): void => {
  test("places the anchor at min(eyeHeight, halfHeight) above floor when inside and falls back when outside", (): void => {
    const tallRoom: IAutoMovieBuiltSpace = {
      id: "hall",
      kind: "room",
      parent: null,
      cells: [
        {
          id: "c0",
          planes: [
            { normal: { x: 0, y: 1, z: 0 }, offset: 4 },
            { normal: { x: 0, y: -1, z: 0 }, offset: -1 },
          ],
        },
      ],
    };
    // Floor at y = 1, ceiling at y = 4 (height 3 m, half 1.5 m): min(EYE_HEIGHT_METERS, 1.5).
    const tallAnchor: ReturnType<typeof readingAnchor> = readingAnchor(
      prepareBuiltSpaceContainment(tallRoom),
      { min: { x: 0, y: 1, z: 0 }, max: { x: 4, y: 4, z: 4 } },
      { x: 2, y: 2.5, z: 2 },
    );
    assert.deepEqual(tallAnchor, {
      x: 2,
      y: 2.5,
      z: 2,
    });

    // Sloped attic plane x + y <= 2.2 contains interior (1, 0.5, 0) but excludes eye (1, 1.5, 0) -> falls back to interior!
    const slopedAttic: IAutoMovieBuiltSpace = {
      id: "attic",
      kind: "room",
      parent: null,
      cells: [
        {
          id: "wedge",
          planes: [
            { normal: { x: 1, y: 1, z: 0 }, offset: 2.2 },
            { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
          ],
        },
      ],
    };
    const fallback: ReturnType<typeof readingAnchor> = readingAnchor(
      prepareBuiltSpaceContainment(slopedAttic),
      { min: { x: 0, y: 0, z: 0 }, max: { x: 3, y: 3, z: 3 } },
      { x: 1, y: 0.5, z: 0 },
    );
    assert.deepEqual(fallback, { x: 1, y: 0.5, z: 0 });
  });
});
