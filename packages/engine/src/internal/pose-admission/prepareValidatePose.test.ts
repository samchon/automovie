import { createSkeleton } from "../../../../../test/src/features/internal/createSkeleton";
import { joint } from "../../../../../test/src/features/internal/joint";
import { makePose } from "../../../../../test/src/features/internal/makePose";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../../validation/AutoMovieEngineViolationCollector";
import { prepareValidatePose } from "./prepareValidatePose";

test("appends skewed pose diagnostics in input order and resets joint membership for each read", () => {
  const read = prepareValidatePose(createSkeleton());
  const borrowed = new AutoMovieEngineViolationCollector();
  const pose = {
    ...makePose([
      joint("jaw", { flexion: 10 }),
      joint("leftLowerArm", { flexion: 30 }),
      joint("leftLowerArm", { flexion: 60 }),
    ], {
      translation: { x: 0, y: 1, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 0, z: 1 },
    }),
    skeleton: "other",
  };
  assert.equal(read({ pose, collector: borrowed, path: "take.pose" }), borrowed);
  assert.deepEqual(
    borrowed.items.map(({ kind, path }) => [kind, path]),
    [
      ["type", "take.pose.skeleton"],
      ["range", "take.pose.root.scale.y"],
      ["type", "take.pose.joints[0].bone"],
      ["type", "take.pose.joints[2].bone"],
    ],
  );
  const next = read({ pose: makePose([joint("leftLowerArm", { flexion: 60 })]) });
  assert.notEqual(next, borrowed);
  assert.deepEqual(next.items, []);
  assert.equal(borrowed.items.length, 4);
});
