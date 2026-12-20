import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENE_FPS } from "../../scenes/SCENE_FPS";
import { TakeCompute } from "./TakeCompute";
import { prepareTakeAttachments } from "./prepareTakeAttachments";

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
 * Spying on `prepareTakeAttachments.read` restores the real reader in `finally`
 * while keeping the test eligible for the bundled Vitest runner.
 */
test("a custody reader that throws refuses the take and the preview with its reason", (): void => {
  const spy = vi.spyOn(prepareTakeAttachments, "read").mockImplementation((): never => {
    throw new Error("custody reader unavailable");
  });
  try {
    const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(PAIR, SCENE_FPS);
    assert(!("track" in made));
    assert.match(made.message, /custody reader unavailable/);
    const response = TakeCompute.answer({ kind: "take", fps: SCENE_FPS, preview: true, composition: PAIR });
    assert(response.kind === "refusal");
    assert.equal(response.value, null);
    assert.match(response.refusal.message, /custody reader unavailable/);
  } finally {
    spy.mockRestore();
  }
  // The same pair plays with the real reader, so only the reader refused it.
  assert("track" in TakeCompute.take(PAIR, SCENE_FPS));
});
