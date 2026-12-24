import assert from "node:assert/strict";
import { AutoMovieGeometryService } from "@automovie/geometry";
import type { IAutoMovieFluidDomain } from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "@automovie/physics";
import { test } from "vitest";
import { serviceEnvironment } from "../internal/test/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../internal/test/engine/serviceFixturesInternal/serviceNetwork";
import { AutoMovieFilmSubjects } from "./AutoMovieFilmSubjects";

test("the drainage of a wet room is a fluid domain that physics accepts", (): void => {
  const bed: number[] = new Array(20).fill(0);
  bed[14] = 0.125;
  const domain: IAutoMovieFluidDomain = {
    version: 1,
    id: "bath-floor",
    units: "meter",
    grid: { columns: 4, rows: 5, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: { fixedStepDuration: 0.0625, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 0.5, maxSteps: 1000 },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed,
    depth: new Array(20).fill(0),
    solid: new Array(20).fill(false),
    sources: [{ id: "rain", column: 0, row: 0, flowRate: 0.001, start: 0, end: null }],
    drains: [],
    sprays: [],
  };
  const lowered = AutoMovieGeometryService.lowerWetZoneDrainage({ network: serviceNetwork(), zone: "bath-zone", domain });
  assert.ok(lowered.success);
  assert.ok(lowered.value.drains.length > 0);
  assert.ok(AutoMoviePhysicsFluid.validate({ domain: lowered.value }).success);
});

test("a merged shot keeps the networks with their generated runs in subject order", () => {
  const environment = serviceEnvironment();
  const first = serviceNetwork();
  const second = { ...serviceNetwork(), id: "extension" };
  const left = AutoMovieFilmSubjects.stageServiceNetwork({ network: first, environment, sides: 8 });
  const right = AutoMovieFilmSubjects.stageServiceNetwork({ network: second, environment, sides: 8 });
  assert.ok(left.success && right.success);
  const shot = AutoMovieFilmSubjects.mergeContributions([left.value, { landmarks: [] }, right.value]);
  assert.deepEqual(shot.serviceNetworks, [first, second]);
  assert.notEqual(shot.serviceNetworks, left.value.serviceNetworks);
  assert.equal(left.value.serviceNetworks?.length, 1);
  assert.equal(shot.landmarks, undefined);
  const ids = [first, second].flatMap((network) => network.segments.map((run) => network.id + "/" + run.id));
  assert.deepEqual(shot.models?.map(({ id }) => id), ids);
  assert.deepEqual(shot.set?.map(({ model }) => model), ids);
  const invalid = AutoMovieFilmSubjects.stageServiceNetwork({ network: { ...first, environment: "missing" }, environment, sides: 8 });
  assert.ok(!invalid.success && invalid.value === null);
});
