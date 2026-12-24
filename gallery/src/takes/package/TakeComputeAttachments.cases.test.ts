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
 * A failing custody reader leaves the take without attachments, and the take says so.
 *
 * Spying on `prepareTakeAttachments.read` restores the real reader in `finally`
 * while keeping the test eligible for the bundled Vitest runner.
 */
test("a custody reader that throws leaves the pair drawn with its reason", (): void => {
  const spy = vi.spyOn(prepareTakeAttachments, "read").mockImplementation((): never => {
    throw new Error("custody reader unavailable");
  });
  try {
    const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(PAIR, SCENE_FPS);
    assert(!("track" in made));
    assert.match(made.message, /custody reader unavailable/);
    const response = TakeCompute.answer({ kind: "take", fps: SCENE_FPS, composition: PAIR });
    assert(response.kind === "refusal" && response.value !== null);
    assert.match(response.refusal.message, /custody reader unavailable/);
    assert.deepEqual(response.value.errors, response.refusal.errors);
    assert.deepEqual(response.value.figures.map(({ subject }) => subject), ["actor0", "actor1"]);
    assert(response.value.track.frames > 1);
    assert.equal(response.value.track.attachments, undefined);
  } finally {
    spy.mockRestore();
  }
  // The same pair plays with the real reader, so only the reader refused it.
  assert("track" in TakeCompute.take(PAIR, SCENE_FPS));
});

test("a structured custody failure keeps its compiler error beside the drawn pair", (): void => {
  const spy = vi.spyOn(prepareTakeAttachments, "read").mockReturnValue({
    success: false,
    value: [],
    errors: [
      {
        domain: "motion",
        kind: "reach",
        severity: "error",
        performer: "actor0",
        act: "prop",
        instance: 0,
        path: "motion.fit",
        axis: "motion.fit",
        value: 0.005,
        expected: "at most 0.001 m",
        feasible: null,
        reason: "The fitted limb misses its target.",
        fix: "Provide at most one millimetre of endpoint error.",
        location: { subject: "actor0", act: "prop", filmTime: 0 },
      },
    ],
  });
  try {
    const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(PAIR, SCENE_FPS);
    assert(!("track" in made));
    assert.equal(made.kind, "reach");
    assert.equal(made.axis, "motion.fit");
    assert.equal(made.fix, "Provide at most one millimetre of endpoint error.");
    assert.equal(made.take?.figures.length, 2);
  } finally {
    spy.mockRestore();
  }
});
