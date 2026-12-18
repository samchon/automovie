import { AutoMovieCoreFilmTolerance, AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { prepareBallistic } from "../../human-reaction/fall/prepare-human-fall/prepareBallistic";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareFlightCoursePush } from "./prepareFlightCoursePush";

const world = (position: IAutoMovieVector3) => ({
  type: "world",
  transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
}) as const;

describe("prepareFlightCoursePush", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("reaches a direct course end after the push's lead and raised release", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const end: IAutoMovieVector3 = { x: root.x + 0.6, y: root.y + 0.2, z: root.z + 1.5 };
    const lead: number = 0.06166666666666667;
    const span: number = 0.9;
    const lift: number = 0.05;
    const solved = prepareFlightCoursePush(
      context,
      { type: "course", start: world(root), end: world(end), apex: 0.4 },
      "launch",
      lead,
      span,
      lift,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    const { velocity, ahead, raised } = solved.value;
    const travel: number = Math.hypot(end.x - root.x, end.z - root.z);
    const release: IAutoMovieVector3 = {
      x: root.x + ((end.x - root.x) / travel) * ahead,
      y: root.y + raised,
      z: root.z + ((end.z - root.z) / travel) * ahead,
    };
    const drop: number = release.y - end.y;
    const seconds: number = prepareBallistic(
      { position: release, velocity },
      drop,
      AutoMovieCoreGravity.STANDARD,
    ).end;
    const arrived: IAutoMovieVector3 = {
      x: release.x + velocity.x * seconds,
      y: release.y + velocity.y * seconds - (AutoMovieCoreGravity.STANDARD * seconds * seconds) / 2,
      z: release.z + velocity.z * seconds,
    };
    assert.ok(
      Math.abs(arrived.x - end.x) < AutoMovieCoreFilmTolerance.REFINEMENT,
      `x miss ${arrived.x - end.x} m`,
    );
    assert.ok(
      Math.abs(arrived.y - end.y) < AutoMovieCoreFilmTolerance.REFINEMENT,
      `y miss ${arrived.y - end.y} m`,
    );
    assert.ok(
      Math.abs(arrived.z - end.z) < AutoMovieCoreFilmTolerance.REFINEMENT,
      `z miss ${arrived.z - end.z} m`,
    );
  });

  test("keeps a support course's apex launch vertical speed", () => {
    const solved = prepareFlightCoursePush(
      context,
      { type: "course", start: "support", apex: 0.4 },
      "launch",
      0.06166666666666667,
      0.9,
      0.05,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    const expected: number = Math.sqrt(2 * AutoMovieCoreGravity.STANDARD * 0.4);
    assert.ok(Math.abs(solved.value.velocity.y - expected) < 1e-12);
  });
});
