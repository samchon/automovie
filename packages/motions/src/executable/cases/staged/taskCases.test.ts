import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawActs } from "../../../internal/test/staging/drawActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { taskCases } from "./taskCases";

useStageCompiler();

test("the bandage roll goes round the forearm without cutting into the room that the limb and the roll take", (): void => {
  const row = taskCases().find(({ name }) => name === "task-wrap-bandage");
  assert.ok(row);
  const { played } = drawActs(row.stage("f-average"));
  // The limb is 40 mm thick about its axis and the middle of the roll is 12.7 mm from its top.
  const least = 0.04 + 0.018 * Math.SQRT1_2;
  const [from, to] = [played.second("works/arrival0"), played.second("works/arrival7")];
  assert.ok(to > from);
  const samples = 240;
  for (let step = 0; step <= samples; ++step) {
    const second = from + (to - from) * step / samples;
    const arm = played.frame("b", "leftLowerArm", second);
    const axis = AutoMovieGeometryQuaternion.rotateVector(arm.rotation, { x: 0, y: 1, z: 0 });
    const away = AutoMovieGeometryVector3.subtract(played.frame("roll", "top", second).position, arm.position);
    const run = AutoMovieGeometryVector3.dot(away, axis);
    const radius = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(away, { x: axis.x * run, y: axis.y * run, z: axis.z * run }));
    assert.ok(radius >= least, `the roll is ${radius} from the axis of the forearm at ${second}`);
  }
});
