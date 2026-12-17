import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENE_FPS } from "../../scenes/SCENE_FPS";

const PAIR: IPlaygroundComposition = {
  version: 3, seed: "attachments", mutuals: [],
  performers: [0, 1].map((x: number) => ({
    subject: "actor" + x, x, z: 0, yaw: 30 * x, body: "m1", proficiency: "trained" as const,
    actions: [{ name: "stand", params: { hold: 0.4 } }],
  })),
};

/**
 * A failing custody reader is never shown as a take without attachments.
 *
 * The suites share one module graph, which Vitest resets only for isolated
 * files. The failing reader therefore enters a graph of its own and leaves with
 * it, so no other suite computes a take with it.
 */
test("a custody reader that throws refuses the take and the preview with its reason", async (): Promise<void> => {
  vi.resetModules();
  vi.doMock("./prepareTakeAttachments", () => ({
    prepareTakeAttachments: (): never => {
      throw new Error("custody reader unavailable");
    },
  }));
  try {
    const { TakeCompute } = await import("./TakeCompute");
    const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(PAIR, SCENE_FPS);
    assert(!("track" in made));
    assert.match(made.message, /custody reader unavailable/);
    const response = TakeCompute.answer({ kind: "take", fps: SCENE_FPS, preview: true, composition: PAIR });
    assert(response.kind === "refusal");
    assert.equal(response.value, null);
    assert.match(response.refusal.message, /custody reader unavailable/);
  } finally {
    vi.doUnmock("./prepareTakeAttachments");
    vi.resetModules();
  }
  // The same pair plays with the real reader, so only the reader refused it.
  const { TakeCompute } = await import("./TakeCompute");
  assert("track" in TakeCompute.take(PAIR, SCENE_FPS));
});
