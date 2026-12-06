import type { IAutoMovieBlockingCoverage, IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gateCoverage } from "./gateCoverage";

const cameras = [{ id: "hero" }, { id: "side" }, { id: "top" }];

function run(coverage: object[]) {
  const items: [unknown, unknown][] = [];
  const sink = { items, push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  const context = {
    staged: { scene: { cameras } },
    nodeIds: new Set(["ada"]),
    nodePositions: new Map([["ada", { x: 0, y: 0, z: 0 }]]),
    formationPoints: new Map(),
    formationById: new Map(),
    skeleton: () => null,
    hasActorContext: undefined,
    targetAt: undefined,
    out: sink,
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const jobs = gateCoverage(context, "hero", coverage as IAutoMovieBlockingCoverage[]);
  return { items, jobs };
}

const take = (camera: string, over: object = {}): object => ({
  camera,
  framing: "medium",
  move: "static",
  on: { kind: "node", node: "ada" },
  ...over,
});

describe("gateCoverage", (): void => {
  test("each admitted take becomes one job on its staged camera", (): void => {
    const coverage = [take("side"), take("top")];
    const { items, jobs } = run(coverage);
    assert.deepEqual(items, []);
    assert.deepEqual(jobs, [
      { intent: coverage[0], camera: cameras[1] },
      { intent: coverage[1], camera: cameras[2] },
    ]);
  });

  test("an unstaged camera, the live camera and a repeated camera are refused", (): void => {
    const { items, jobs } = run([take("ghost"), take("hero"), take("side"), take("side")]);
    assert.deepEqual(items, [
      ["$blocking.coverage[0].camera", "ghost"],
      ["$blocking.coverage[1].camera", "hero"],
      ["$blocking.coverage[3].camera", "side"],
    ]);
    // The first declaration of a repeated camera is still a take.
    assert.deepEqual(jobs.map((job) => job.camera.id), ["side"]);
  });

  test("an unknown framing or move, or an unresolved subject, yields no job", (): void => {
    const { items, jobs } = run([
      take("side", { framing: "huge" }),
      take("top", { on: { kind: "node", node: "ghost" } }),
    ]);
    assert.deepEqual(items.map((item) => item[0]), ["$blocking.coverage[0].framing", "$blocking.coverage[1].on"]);
    assert.deepEqual(jobs, []);
  });
});
