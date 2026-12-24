import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDialogueChannel } from "@automovie/interface";

import { sampleDialogueChannels } from "./sampleDialogueChannels";

describe("sampleDialogueChannels", (): void => {
  const beak: IAutoMovieDialogueChannel = { channel: "beak", open: 0.02 };
  const shutter: IAutoMovieDialogueChannel = { channel: "shutter", closed: 90, open: 30, visemes: { aa: 1, O: 0.5 } };

  test("moves each channel between its own two values by the level of the voice", (): void => {
    const values: Record<string, number> = sampleDialogueChannels([beak, shutter], 0.25, null, 1);
    assert.deepEqual(Object.keys(values), ["beak", "shutter"]);
    assert.ok(nclose(values["beak"]!, 0.005, 1e-12));
    assert.ok(nclose(values["shutter"]!, 75, 1e-12));
  });

  test("moves a channel by the visemes it names, farther for a louder voice and never beyond open", (): void => {
    function shut(effort: number): number {
      return sampleDialogueChannels([shutter], 0.25, { aa: 0.4, O: 0.4, PP: 0.2 }, effort)["shutter"]!;
    }
    assert.ok(nclose(shut(1), 90 - 60 * 0.6, 1e-12));
    assert.ok(nclose(shut(1.5), 90 - 60 * 0.9, 1e-12));
    assert.ok(nclose(shut(3), 30, 1e-12));
  });
});
