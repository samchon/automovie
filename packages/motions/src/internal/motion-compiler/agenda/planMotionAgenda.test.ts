import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionAgendaRoutes,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { planMotionAgenda } from "./planMotionAgenda";

describe("planMotionAgenda", (): void => {
  /** A 10 m by 6 m hall at ground level. */
  const HALL: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
    { x: 10, y: 0, z: 6 },
    { x: 0, y: 0, z: 6 },
  ];

  /** A closet beside the hall with no connector into it. */
  const CLOSET: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: -3 },
    { x: 4, y: 0, z: -3 },
    { x: 4, y: 0, z: -1 },
    { x: 0, y: 0, z: -1 },
  ];

  /** The hall and the closet, each with one level floor. */
  const ENVIRONMENT: IAutoMovieBuiltEnvironment = {
    version: 1,
    id: "agenda",
    units: "meter",
    buildings: [{ id: "unit", element: "root", space: "site" }],
    models: [],
    modelReferences: [],
    elements: [
      {
        id: "root",
        kind: "building",
        parent: null,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        model: null,
        space: "site",
      },
    ],
    spaces: [
      { id: "site", kind: "building", parent: null, cells: [] },
      { id: "hall", kind: "room", parent: "site", cells: [] },
      { id: "closet", kind: "room", parent: "site", cells: [] },
    ],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [
      {
        space: "hall",
        surface: { id: "hall-floor", kind: "floor", polygon: HALL, height: { kind: "constant", value: 0 } },
      },
      {
        space: "closet",
        surface: { id: "closet-floor", kind: "floor", polygon: CLOSET, height: { kind: "constant", value: 0 } },
      },
    ],
    walkable: ["hall-floor", "closet-floor"],
  };

  /**
   * The door 4 m from the counter, which is 6 m from the exit, all in a
   * straight clear line; the store room in the closet.
   */
  const ROUTES: IAutoMovieMotionAgendaRoutes = {
    environment: ENVIRONMENT,
    places: {
      door: { space: "hall", point: { x: 2, y: 0, z: 5 } },
      counter: { space: "hall", point: { x: 2, y: 0, z: 1 } },
      exit: { space: "hall", point: { x: 8, y: 0, z: 1 } },
      store: { space: "closet", point: { x: 2, y: 0, z: -2 } },
    },
    walkers: { a: { radius: 0.25, height: 1.7, speed: 2 } },
    tolerance: 0,
  };

  /** The counter, the exit and the store room, all open throughout. */
  const STATIONS: IAutoMovieMotionAgenda.IStation[] = ["counter", "exit", "store"].map(
    (id: string): IAutoMovieMotionAgenda.IStation => ({ id, capacity: 1, open: [{ start: 0, end: 100 }] }),
  );

  test("times each walk as its planned route's length over the walker's speed", (): void => {
    const result = planMotionAgenda(
      {
        stations: STATIONS,
        objects: {},
        actors: [{
          subject: "a", from: "door", start: 0,
          jobs: [
            { type: "visit", station: "counter", dwell: 1 },
            { type: "visit", station: "exit", dwell: 1 },
          ],
        }],
      },
      ROUTES,
    );
    assert.ok(result.success, JSON.stringify(result));
    const jobs: readonly IAutoMovieMotionAgendaPlan.IJob[] = result.value.actors[0]!.jobs;
    assert.ok(jobs.every((job): job is IAutoMovieMotionAgendaPlan.IDone => job.status === "done"));
    const done = jobs as readonly IAutoMovieMotionAgendaPlan.IDone[];
    // 4 m at 2 m/s, a 1 s stay, then 6 m at 2 m/s.
    const legs: number[][] = done.flatMap((job) => job.legs.map(({ start, end }) => [start, end]));
    const expected: number[][] = [[0, 2], [3, 6]];
    assert.equal(legs.length, expected.length);
    for (const [index, [start, end]] of expected.entries()) {
      assert.ok(nclose(legs[index]![0]!, start!, 1e-9), `leg ${index} start ${legs[index]![0]}`);
      assert.ok(nclose(legs[index]![1]!, end!, 1e-9), `leg ${index} end ${legs[index]![1]}`);
    }
    assert.deepEqual(result.value.counts.legs, 2);
  });

  test("fails a walk the route planner refuses with the planner's findings", (): void => {
    const result = planMotionAgenda(
      {
        stations: STATIONS,
        objects: {},
        actors: [{
          subject: "a", from: "door", start: 0,
          jobs: [
            { type: "visit", station: "store", dwell: 1 },
            { type: "visit", station: "exit", dwell: 1 },
          ],
        }],
      },
      ROUTES,
    );
    assert.ok(result.success, JSON.stringify(result));
    const [store, exit] = result.value.actors[0]!.jobs;
    assert.ok(store!.status === "failed" && store!.cause.kind === "unreachable");
    assert.deepEqual([store!.cause.from, store!.cause.to, store!.cause.at], ["door", "store", 0]);
    assert.deepEqual(store!.cause.errors.map(({ kind }) => kind), ["unreachable"]);
    assert.deepEqual(exit, { job: 1, type: "visit", status: "failed", cause: { kind: "after", job: 0 } });
  });

  test("refuses a place with no position, an actor with no walker and a walker at rest", (): void => {
    const result = planMotionAgenda(
      {
        stations: [...STATIONS, { id: "kiosk", capacity: 1, open: [{ start: 0, end: 100 }] }],
        objects: {},
        actors: [
          { subject: "a", from: "door", start: 0, jobs: [{ type: "patrol", route: ["counter", "yard"], repetitions: 1 }] },
          { subject: "b", from: "door", start: 0, jobs: [{ type: "visit", station: "exit", dwell: 1 }] },
        ],
      },
      { ...ROUTES, walkers: { a: { radius: 0.25, height: 1.7, speed: 0 } } },
    );
    assert.equal(result.success, false);
    assert.deepEqual(
      result.success ? [] : result.errors.map(({ path }) => path),
      [
        "stations[3].id",
        "actors[0].jobs[0].route[1]",
        "walkers.a.speed",
        "actors[1].subject",
      ],
    );
  });
});
