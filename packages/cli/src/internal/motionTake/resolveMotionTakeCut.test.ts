import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { resolveMotionTakeCut } from "./resolveMotionTakeCut";

type Source = Parameters<typeof resolveMotionTakeCut>[0];

/** An edit of two two-second shots, A then B, at 24 fps. */
function source(entries: readonly string[] = ["A", "B"]): Source {
  const shot = (id: string): Source["shots"][number] => ({
    id,
    name: null,
    scene: "kitchen",
    camera: "main",
    cameraMotion: null,
    performances: [],
    objectMotions: [],
    duration: 2,
    events: [],
  });
  return {
    edit: {
      sequence: { id: "film", name: "Film" },
      fps: 24,
      entries: entries.map((id: string) => ({ shot: id, trim: null, playbackRate: 1, transition: null })),
      requiredEvents: [],
      pacing: "Even.",
      continuity: "Kept.",
    },
    shots: [shot("A"), shot("B")],
  };
}

describe("resolveMotionTakeCut", () => {
  test("resolves an output time to the occurrence and source time of its shot", () => {
    const admitted: ReturnType<typeof resolveMotionTakeCut> = resolveMotionTakeCut(source(), { outputSeconds: 3 });
    assert(admitted.success);
    const cut: (typeof admitted)["value"] = admitted.value;
    assert.deepEqual(cut.anchor, { sequence: "film", entry: 1, shot: "B", outputSeconds: 3, sourceSeconds: 1, side: "after" });
    assert.equal(cut.sequence.id, "film");
    assert.deepEqual(
      cut.shots.map(({ id }) => id),
      ["A", "B"],
    );
  });

  test("refuses an edit the editorial owner refuses, naming its violations", () => {
    const refused: ReturnType<typeof resolveMotionTakeCut> = resolveMotionTakeCut(source(["A", "C"]), { outputSeconds: 1 });
    assert.equal(refused.success, false);
    assert.equal(refused.value, null);
    assert.equal(refused.errors[0]?.domain, "constraint");
    const unanchored: ReturnType<typeof resolveMotionTakeCut> = resolveMotionTakeCut(source(), { outputSeconds: 5 });
    assert.equal(unanchored.success, false);
    assert.equal(unanchored.errors[0]?.path, "$input.selection.outputSeconds");
    assert.equal(unanchored.value?.sequence.id, "film");
    assert.equal(unanchored.value?.prepared.timeline.runtime, 4);
  });
});
