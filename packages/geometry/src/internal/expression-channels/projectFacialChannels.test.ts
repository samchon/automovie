import type { AutoMovieFacialControlChannel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFacialProjection } from "./IFacialProjection";
import { projectFacialChannels } from "./projectFacialChannels";

describe("projectFacialChannels", () => {
  /** A face with ARKit's 52 channels alone carries no addition. */
  function none(): boolean {
    return false;
  }

  test("raises the whole inner brow from its two halves and stops at 1", () => {
    const halves: IFacialProjection = projectFacialChannels([
      { channel: "browInnerUpLeft", weight: 1 },
      { channel: "browInnerUpRight", weight: 1 },
    ], none);
    assert.deepEqual(halves, {
      channels: [{ channel: "browInnerUp", weight: 1 }],
      unmapped: [],
    });
    const over: IFacialProjection = projectFacialChannels([
      { channel: "browInnerUp", weight: 0.75 },
      { channel: "browInnerUpLeft", weight: 1 },
    ], none);
    assert.deepEqual(over.channels, [{ channel: "browInnerUp", weight: 1 }]);
  });

  test("keeps an addition the face carries and projects the one it lacks", () => {
    const result: IFacialProjection = projectFacialChannels([
      { channel: "nostrilDilateLeft", weight: 1 },
      { channel: "nostrilDilateRight", weight: 1 },
      { channel: "jawOpen", weight: 0.5 },
    ], (channel: AutoMovieFacialControlChannel): boolean =>
      channel === "nostrilDilateLeft");
    assert.deepEqual(result, {
      channels: [
        { channel: "nostrilDilateLeft", weight: 1 },
        { channel: "noseSneerRight", weight: 0.25 },
        { channel: "jawOpen", weight: 0.5 },
      ],
      unmapped: [],
    });
  });

  test("reports an addition no base channel stands for", () => {
    const result: IFacialProjection = projectFacialChannels([
      { channel: "neckTensionLeft", weight: 1 },
    ], none);
    assert.deepEqual(result, { channels: [], unmapped: ["neckTensionLeft"] });
  });
});
