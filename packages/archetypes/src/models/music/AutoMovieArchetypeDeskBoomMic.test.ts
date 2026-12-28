import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDeskBoomMic } from "./AutoMovieArchetypeDeskBoomMic";

test("positions the arm's end relative to the shoulder for varied upperDrop and preserves dual detail", (): void => {
  const { REFERENCE } = AutoMovieArchetypeDeskBoomMic;
  const standard = AutoMovieArchetypeDeskBoomMic.part();
  const dropped = AutoMovieArchetypeDeskBoomMic.part({
    upperDrop: REFERENCE.lowerRise * 1.1,
  });
  readObjects({ standard, dropped }, ({ site }) => {
    const standardMic = site("standard", "micMount").at;
    const droppedMic = site("dropped", "micMount").at;
    const shoulderY = REFERENCE.jawThickness + REFERENCE.postHeight;
    assert.ok(
      standardMic[1] > shoulderY,
      "reference arm keeps mic mount above shoulder",
    );
    assert.ok(
      droppedMic[1] < shoulderY,
      "excessive upperDrop drops mic mount below shoulder",
    );
  });
  assertPartDualDetail({ standard });
  assertPartDetail(standard, {
    ports: ["base"],
    state: { baseYaw: 30, lowerPitch: 10, upperPitch: 10, headTilt: 10 },
    label: "DeskBoomMic",
  });
});
