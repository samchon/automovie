import { nclose } from "@automovie/config";
import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkSceneTakes } from "./checkSceneTakes";
import { sceneChecks } from "./sceneChecks";

/**
 * The guides start in one file, fan out in reverse order and close into
 * two ranks. At the last displayed pose only the front pair should be down.
 */
for (const job of checkSceneTakes.list(["column-to-square"]))
  test(`the guides form a square and hold the kneel in ${job.label}`, () => {
    const result = checkSceneTakes.play(job, checkSceneTakes.compose(job));
    const failure = sceneChecks.judge(job, result);
    if (!result.success || failure !== null) assert.fail(failure ?? job.label);
    const { baked, performance } = result.value;
    assert.ok(performance);
    const guides = baked.timeline.tracks.map(({ subject, spans }) => {
      const move = spans[0]!.events.find(({ name }) => name === "move");
      assert.ok(move);
      const read = performance.preparePerformer(subject).prepareBones([
        "hips", "rightLowerLeg", "rightFoot",
      ]);
      const corner = spans[1]!;
      assert.ok(nclose(corner.from, 12), "all guides leave the line on count 24");
      return {
        read,
        start: read(0)[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        time: move.seconds,
        arrival: spans[3]!.to,
      };
    });
    assert.equal(guides.length, 4);
    guides.sort((a, b) => b.start.z - a.start.z);
    for (const [index, guide] of guides.entries()) {
      if (index > 0) {
        const previous = guides[index - 1]!;
        assert.ok(guide.time < previous.time, "the farther guide moves first");
      }
      const line = guide.read(12)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
      const square = guide.read(guide.arrival)[AutoMovieEngineBoneIndex.hips]!;
      const front: boolean = index < 2;
      const position: IAutoMovieVector3 = square.worldPosition;
      const face: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        square.worldRotation, { x: 0, y: 0, z: 1 },
      );
      // Keep each pelvis in the middle half of its two-step lane.
      const halfStep: number = 0.381;
      const side: number = index % 2 === 0 ? 1 : -1;
      assert.ok(Math.abs(guide.start.x) < halfStep, "one starting file");
      assert.ok(Math.abs(line.z - 1.524) < halfStep, "one line at the change");
      assert.ok(Math.abs(side * line.x - (front ? 0.762 : 2.286)) < halfStep);
      assert.ok(Math.abs(side * position.x - 3.048) < halfStep);
      assert.ok(Math.abs(position.z - (front ? 9.144 : 3.048)) < halfStep);
      assert.ok(face.x * position.x > 0 && (front ? face.z > 0 : face.z < 0));
      const end = guide.read(baked.duration);
      const knee = end[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition;
      const ankle = end[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
      // A kneeling shank lies nearer horizontal than vertical.
      assert.equal(Math.abs(knee.y - ankle.y) < Math.hypot(knee.x - ankle.x, knee.z - ankle.z), front);
    }
  });
