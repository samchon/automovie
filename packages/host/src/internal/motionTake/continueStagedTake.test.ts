import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieSequence,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { takeSequence } from "../test/takeSequence";
import { continueStagedTake } from "./continueStagedTake";
import { resolveMotionTakeCut } from "./resolveMotionTakeCut";

const location = { file: "ball.ts", line: 1, column: 1 };

const BALL: IAutoMovieStagingBody = {
  id: "ball", location,
  rig: {
    type: "rig", id: "ball", location, links: [{
      id: "ball",
      mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
      solids: [],
    }],
  },
};

/** A free ball for so many seconds. */
function falls(id: string, seconds: number, body: IAutoMovieStagingBody): IAutoMovieStaging {
  return {
    type: "staging", id, location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "stop" },
    bodies: [body],
    statements: [{ type: "instant", id: "stop", location, at: { type: "second", second: seconds } }],
  };
}

/** The height of the ball and its rate at second 0. */
function begin({ bodies, curves }: IAutoMovieStagedMotion): readonly [number, number] {
  const placement = bodies[0]?.placements[0];
  assert(placement?.type === "free");
  const { coefficients } = curves[placement.place]!;
  return [coefficients[4]!, coefficients[5]!];
}

test("a staging goes on from the place and the speed at the saved second", (): void => {
  const played: IAutoMovieSequence = takeSequence(["A"]);
  const [entry] = played.entries;
  assert(entry?.type === "play" && entry.shot.type === "shot");
  const staging: IAutoMovieStaging = falls("falls", 2, {
    ...BALL,
    start: { in: { type: "world" }, place: { position: { x: 0, y: 25, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  });
  const sequence: IAutoMovieSequence = {
    ...played,
    entries: [{
      ...entry,
      shot: { ...entry.shot, scene: { type: "scene", id: "yard", name: null, location, staging, environment: null } },
    }],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    for (const second of [0.5, 1]) {
      const cut = resolveMotionTakeCut(compiler, { declarations: [sequence], sequence: "film" }, { outputSeconds: second });
      assert(cut.success);
      const { value }: ReturnType<typeof continueStagedTake> = continueStagedTake(
        compiler, falls("goes-on", 1, BALL), cut.value,
      );
      assert(value);
      const [height, rate] = begin(value.motion);
      // The tolerance of the staging in metres, and what it lets the speed differ by in a second.
      assert.ok(Math.abs(height - (25 - (9.81 * second ** 2) / 2)) <= 0.001);
      assert.ok(Math.abs(rate + 9.81 * second) <= 0.001);
    }
  } finally {
    compiler.close();
  }
});

test("a play without a staging says why nothing goes on", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const cut = resolveMotionTakeCut(compiler, { declarations: [takeSequence(["A"])], sequence: "film" }, { outputSeconds: 1 });
    assert(cut.success);
    const { value, findings }: ReturnType<typeof continueStagedTake> = continueStagedTake(
      compiler, falls("goes-on", 1, BALL), cut.value,
    );
    assert.equal(value, null);
    assert.equal(findings[0]?.severity, "error");
  } finally {
    compiler.close();
  }
});
