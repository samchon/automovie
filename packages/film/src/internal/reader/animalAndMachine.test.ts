import type {
  IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieStagedMotion, IAutoMovieVector2, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitSingle } from "../camera/fitSingle";
import { picturePoint } from "../camera/picturePoint";
import { prepareSingle } from "../camera/prepareSingle";
import type { IStagedScene } from "../staged/IStagedScene";
import { HORSE_SITES, horseMotion } from "../test/staged/horseMotion";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import { stagedContinuity } from "./stagedContinuity";
import { stagedFacts } from "./stagedFacts";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function site(body: string, frame: string) {
  return { kind: "feature", frame: { type: "body", body, frame } } as const;
}

/** A scene of which a shot reads the given places. */
function scene(motion: IAutoMovieStagedMotion, read: readonly ReturnType<typeof site>[] = []): IStagedScene {
  const prepared: ReturnType<typeof prepareTestScene> = prepareTestScene(motion,
    { events: [{ id: "seen", predicates: read.map((subject) => ({ kind: "position", subject })) }] });
  assert.ok(prepared.success);
  return prepared.value;
}

test("a horse in every stride and a crane with its arm out fill the asked height of the picture", (): void => {
  const projection: IAutoMovieFilmView.IProjection = { left: -0.08, right: 0.08, top: 0.045, bottom: -0.045, near: 0.1, far: 1e3 };
  const goal: Parameters<typeof prepareSingle>[1] = { top: 0.15, bottom: 0.85, point: { x: 0.5, y: 0.5 }, bearing: { x: 0.4, y: 0.1, z: 1 } };
  const gate: ReturnType<typeof prepareSingle> = prepareSingle(projection, goal);
  assert.ok(gate);
  for (const [body, sites, motion] of [
    ["horse", HORSE_SITES, horseMotion([0, 0, 0, 0])],
    ["horse", HORSE_SITES, horseMotion([35, -20, -30, 25])],
    ["post", ["top", "base", "flag"], postMotion(ORIGIN, ORIGIN)],
  ] as const) {
    const selectors = sites.map((frame) => site(body, frame));
    const staged: IStagedScene = scene(motion, selectors);
    const facts: ReturnType<typeof stagedFacts> = stagedFacts(staged, staged.read(1), null);
    const points: readonly IAutoMovieVector3[] = selectors.map((selector): IAutoMovieVector3 => {
      const point: IAutoMovieVector3 | string = facts.point(selector);
      assert.ok(typeof point !== "string", String(point));
      return point;
    });
    const camera: IAutoMovieResolvedCamera | null = fitSingle({ points, projection }, gate);
    assert.ok(camera);
    const heights: readonly number[] = points.map((point): number => {
      const at: IAutoMovieVector2 | null = picturePoint({ camera, projection }, point);
      assert.ok(at);
      return at.y;
    });
    assert.ok(Math.abs(Math.min(...heights) - goal.top) < 1e-9, body);
    assert.ok(Math.abs(Math.max(...heights) - goal.bottom) < 1e-9, body);
  }
});

test("a horse continues over a cut with all four legs, and the leg that jumps is named", (): void => {
  const stride: IStagedScene = scene(horseMotion([35, -20, -30, 25]));
  function cut(after: IAutoMovieStagedMotion): ReturnType<typeof stagedContinuity> {
    return stagedContinuity(stride, scene(after), 1, 1, { node: "horse", component: "rotation", tolerance: 0.01 });
  }
  const same: ReturnType<typeof stagedContinuity> = cut(horseMotion([35, -20, -30, 25]));
  assert.ok(typeof same !== "string" && same.change < 1e-7);
  const jump: ReturnType<typeof stagedContinuity> = cut(horseMotion([35, -20, 10, 25]));
  assert.ok(typeof jump === "string" && jump.includes("horse/hindLeft"), String(jump));
});
