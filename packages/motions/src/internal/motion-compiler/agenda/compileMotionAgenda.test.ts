import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaOutput,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieMotionAgendaRoutes,
  IAutoMovieMotionBinding,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";

describe("the agenda command", (): void => {
  /** One 10 m by 6 m hall at ground level. */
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
    ],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [
      {
        space: "hall",
        surface: {
          id: "hall-floor",
          kind: "floor",
          polygon: [
            { x: 0, y: 0, z: 0 },
            { x: 10, y: 0, z: 0 },
            { x: 10, y: 0, z: 6 },
            { x: 0, y: 0, z: 6 },
          ],
          height: { kind: "constant", value: 0 },
        },
      },
    ],
    walkable: ["hall-floor"],
  };

  /** The door 4 m from the counter, which is 6 m from the exit. */
  const ROUTES: IAutoMovieMotionAgendaRoutes = {
    environment: ENVIRONMENT,
    places: {
      door: { space: "hall", point: { x: 2, y: 0, z: 5 } },
      counter: { space: "hall", point: { x: 2, y: 0, z: 1 } },
      exit: { space: "hall", point: { x: 8, y: 0, z: 1 } },
    },
    walkers: { a: { radius: 0.25, height: 1.7, speed: 2 } },
    tolerance: 0,
  };

  /** One actor who visits the counter, then the exit. */
  const AGENDA: IAutoMovieMotionAgenda = {
    stations: ["counter", "exit"].map(
      (id: string): IAutoMovieMotionAgenda.IStation => ({ id, capacity: 1, open: [{ start: 0, end: 100 }] }),
    ),
    objects: {},
    actors: [{
      subject: "a", from: "door", start: 0,
      jobs: [
        { type: "visit", station: "counter", dwell: 1 },
        { type: "visit", station: "exit", dwell: 1 },
      ],
    }],
  };

  /** A root that plans the agenda with the `routes` binding. */
  function compile(agenda: IAutoMovieMotionAgenda): IAutoMovieMotionPlan {
    const program: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({
      roots: [
        {
          name: "agenda",
          parameters: [{ type: "agendaRoutes", name: "routes" }],
          commands: [{ type: "agenda", source: "plan", agenda, routes: "routes" }],
          outputs: [0],
        },
      ],
    });
    assert.ok(program.success, JSON.stringify(program));
    return program.value;
  }

  /** The published agenda output of one bind. */
  function bind(plan: IAutoMovieMotionPlan, binding: IAutoMovieMotionBinding): IAutoMovieMotionAgendaOutput {
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([binding]);
    assert.ok(bound.success, JSON.stringify(bound));
    const output: IAutoMovieMotionOutput | undefined = bound.value[0];
    assert.ok(output?.type === "agenda", "the agenda program lost its output");
    return output;
  }

  test("publishes the plan its routes binding times", (): void => {
    const output: IAutoMovieMotionAgendaOutput = bind(
      compile(AGENDA),
      { type: "agendaRoutes", name: "routes", generation: 1, value: ROUTES },
    );
    assert.ok(output.value.success, JSON.stringify(output.value));
    const jobs = output.value.value.actors[0]!.jobs as readonly IAutoMovieMotionAgendaPlan.IDone[];
    // 4 m at 2 m/s, a 1 s stay, then 6 m at 2 m/s.
    const legs: number[][] = jobs.flatMap((job) => job.legs.map(({ start, end }) => [start, end]));
    assert.equal(legs.length, 2);
    for (const [index, [start, end]] of [[0, 2], [3, 6]].entries()) {
      assert.ok(nclose(legs[index]![0]!, start!, 1e-9), `leg ${index} start ${legs[index]![0]}`);
      assert.ok(nclose(legs[index]![1]!, end!, 1e-9), `leg ${index} end ${legs[index]![1]}`);
    }
  });

  test("keeps the plan while the routes binding is unchanged, and plans again for a new generation", (): void => {
    const plan: IAutoMovieMotionPlan = compile(AGENDA);
    const first: IAutoMovieMotionAgendaOutput = bind(plan, { type: "agendaRoutes", name: "routes", generation: 1, value: ROUTES });
    const same: IAutoMovieMotionAgendaOutput = bind(plan, { type: "agendaRoutes", name: "routes", generation: 1, value: ROUTES });
    const next: IAutoMovieMotionAgendaOutput = bind(plan, { type: "agendaRoutes", name: "routes", generation: 2, value: ROUTES });
    assert.equal(same.value, first.value);
    assert.notEqual(next.value, first.value);
    assert.deepEqual(next.value, first.value);
  });

  test("publishes the refusal of an actor with no walker as data", (): void => {
    const output: IAutoMovieMotionAgendaOutput = bind(
      compile({ ...AGENDA, actors: [{ ...AGENDA.actors[0]!, subject: "b" }] }),
      { type: "agendaRoutes", name: "routes", generation: 1, value: ROUTES },
    );
    assert.ok(!output.value.success);
    assert.deepEqual(output.value.errors.map(({ axis }) => axis), ["actors[0].subject"]);
  });

  test("refuses a bind without its routes, and a routes generation that is not finite", (): void => {
    const plan: IAutoMovieMotionPlan = compile(AGENDA);
    const missing: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([]);
    assert.ok(!missing.success);
    const endless: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.bind([
      { type: "agendaRoutes", name: "routes", generation: Number.NaN, value: ROUTES },
    ]);
    assert.ok(!endless.success);
    assert.ok(
      endless.errors.some((error) => JSON.stringify(error).includes("routes.generation")),
      JSON.stringify(endless.errors),
    );
  });
});
