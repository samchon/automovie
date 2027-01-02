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

const BALL: IAutoMovieStagingBody = {
  id: "ball",
  rig: {
    type: "rig", id: "ball", links: [{
      id: "ball",
      mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
      solids: [],
    }],
  },
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/** A ball animated linearly from y = 25 to y = 25 - 6 * seconds along an authored root curve. */
function moves(id: string, seconds: number, body: IAutoMovieStagingBody, moveRoot: boolean): IAutoMovieStaging {
  return {
    type: "staging", id, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: 0, z: 0 }, clearance: null, end: { type: "instant", id: "stop" },
    bodies: [body],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: seconds } },
      ...(moveRoot
        ? [{
            type: "base" as const,
            id: "drop",
            body: "ball",
            during: { type: "interval" as const, from: { type: "instant" as const, id: "start" }, to: { type: "instant" as const, id: "stop" } },
            pace: { type: "keyed" as const },
            keys: [],
            root: {
              keys: [
                { at: { type: "instant" as const, id: "start" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
                { at: { type: "instant" as const, id: "stop" }, place: { position: { x: 0, y: -6 * seconds, z: 0 }, rotation: IDENTITY } },
              ],
            },
          }]
        : []),
    ],
  };
}

/** The height of the ball and its rate at second 0. */
function begin({ bodies, curves }: IAutoMovieStagedMotion): readonly [number, number] {
  const placement = bodies[0]?.placements[0];
  assert(placement?.type === "free");
  if (placement.place < 0) return [bodies[0]!.start?.root.position.y ?? NaN, 0];
  const { coefficients } = curves[placement.place]!;
  return coefficients.length === 3
    ? [coefficients[1]!, 0]
    : [coefficients[4]!, coefficients[5]!];
}

test("a staging goes on from the place at the saved second", (): void => {
  const played: IAutoMovieSequence = takeSequence(["A"]);
  const [entry] = played.entries;
  assert(entry?.type === "play" && entry.shot.type === "shot");
  const staging: IAutoMovieStaging = moves("moves", 2, {
    ...BALL,
    start: { in: { type: "world" }, place: { position: { x: 0, y: 25, z: 0 }, rotation: IDENTITY } },
  }, true);
  const sequence: IAutoMovieSequence = {
    ...played,
    entries: [{
      ...entry,
      shot: { ...entry.shot, scene: { type: "scene", id: "yard", name: null, staging, environment: null } },
    }],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    for (const second of [0.5, 1]) {
      const cut = resolveMotionTakeCut(compiler, { declarations: [sequence], sequence: "film" }, { outputSeconds: second });
      assert(cut.success);
      const { value }: ReturnType<typeof continueStagedTake> = continueStagedTake(
        compiler, moves("goes-on", 1, BALL, false), cut.value,
      );
      assert(value);
      const [height, rate] = begin(value.motion);
      // Keyed rest-to-rest cubic over [0, 2] follows y(t) = 25 - 12 * (3u^2 - 2u^3), u = t / 2.
      const u: number = cut.value.occurrence.filmSecond / 2;
      const expectedHeight: number = 25 - 12 * (3 * u * u - 2 * u * u * u);
      assert.ok(Math.abs(height - expectedHeight) <= 0.001, `height=${height} expected=${expectedHeight} (t=${cut.value.occurrence.filmSecond})`);
      assert.ok(Math.abs(rate) <= 0.001, `rate=${rate} expected=0`);
    }
  } finally {
    compiler.close();
  }
});

