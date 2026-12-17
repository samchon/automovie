import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAgendaSimulation } from "./IAgendaSimulation";
import { createAgendaSimulation } from "./createAgendaSimulation";

/**
 * Cases ported from SimPy's `tests/test_resources.py` (MIT;
 * gitlab.com/team-simpy/simpy, commit
 * f43816490c6f76f336ad6e457d3cab9f386894af): `test_resource`,
 * `test_resource_slots`, `test_resource_immediate_requests`,
 * `test_resource_with_priority_queue` and `test_filter_store`.
 */
describe("createAgendaSimulation", (): void => {
  test("test_resource: capacity one serves a then b", (): void => {
    const env: IAgendaSimulation = createAgendaSimulation();
    const resource: IAgendaSimulation.IResource = env.resource(1, (): void => {});
    const log: [string, number][] = [];
    const user = function* (name: string): Generator<IAgendaSimulation.IEvent, void, unknown> {
      const request: IAgendaSimulation.IRequest = resource.request(1);
      yield request;
      yield env.timeout(1);
      resource.release(request);
      log.push([name, env.now()]);
    };
    env.process(user("a"));
    env.process(user("b"));
    env.run();
    assert.deepEqual(log, [["a", 1], ["b", 2]]);
  });

  test("test_resource_slots: capacity three serves nine in threes", (): void => {
    const env: IAgendaSimulation = createAgendaSimulation();
    const resource: IAgendaSimulation.IResource = env.resource(3, (): void => {});
    const log: [string, number][] = [];
    for (let i: number = 0; i < 9; ++i)
      env.process((function* (): Generator<IAgendaSimulation.IEvent, void, unknown> {
        const request: IAgendaSimulation.IRequest = resource.request(1);
        yield request;
        log.push([String(i), env.now()]);
        yield env.timeout(1);
        resource.release(request);
      })());
    env.run();
    assert.deepEqual(log, [
      ["0", 0], ["1", 0], ["2", 0], ["3", 1], ["4", 1], ["5", 1], ["6", 2], ["7", 2], ["8", 2],
    ]);
  });

  test("test_resource_immediate_requests: a release and a new request do not jump the queue", (): void => {
    const env: IAgendaSimulation = createAgendaSimulation();
    const resource: IAgendaSimulation.IResource = env.resource(1, (): void => {});
    const log: Record<string, number[]> = { a: [], b: [] };
    const child = function* (name: string): Generator<IAgendaSimulation.IEvent, void, unknown> {
      for (let i: number = 0; i < 3; ++i) {
        const request: IAgendaSimulation.IRequest = resource.request(1);
        yield request;
        log[name]!.push(env.now());
        yield env.timeout(1);
        resource.release(request);
      }
    };
    env.process(child("a"));
    env.process(child("b"));
    env.run();
    assert.deepEqual(log, { a: [0, 2, 4], b: [1, 3, 5] });
  });

  test("test_resource_with_priority_queue: a lower priority jumps waiting requests", (): void => {
    const env: IAgendaSimulation = createAgendaSimulation();
    const resource: IAgendaSimulation.IResource = env.resource(1, (): void => {});
    const granted: number[] = [];
    const cases: [number, number, number][] = [[0, 2, 0], [2, 3, 10], [2, 3, 15], [4, 1, 5]];
    for (const [delay, priority] of cases)
      env.process((function* (): Generator<IAgendaSimulation.IEvent, void, unknown> {
        yield env.timeout(delay);
        const request: IAgendaSimulation.IRequest = resource.request(priority);
        yield request;
        granted.push(env.now());
        yield env.timeout(5);
        resource.release(request);
      })());
    env.run();
    assert.deepEqual(granted, [0, 5, 10, 15]);
    assert.deepEqual(cases.map(([, , at]) => at).sort((a, b) => a - b), granted);
  });

  test("test_filter_store: a getter waits for the item its filter accepts", (): void => {
    const env: IAgendaSimulation = createAgendaSimulation();
    const store: IAgendaSimulation.IStore = env.store();
    const got: [string, number][] = [];
    env.process((function* (): Generator<IAgendaSimulation.IEvent, void, unknown> {
      const item: unknown = (yield store.get((item: string): boolean => item === "b")) as string;
      got.push([item as string, env.now()]);
    })());
    env.process((function* (): Generator<IAgendaSimulation.IEvent, void, unknown> {
      yield store.put("a");
      yield env.timeout(1);
      yield store.put("b");
    })());
    env.run();
    assert.deepEqual(got, [["b", 1]]);
    assert.deepEqual(store.items, ["a"]);
  });

  test("ties at one second run in the order scheduled", (): void => {
    const env: IAgendaSimulation = createAgendaSimulation();
    const log: string[] = [];
    for (const name of ["x", "y", "z"])
      env.process((function* (): Generator<IAgendaSimulation.IEvent, void, unknown> {
        yield env.timeout(1);
        log.push(name);
      })());
    env.run();
    assert.deepEqual(log, ["x", "y", "z"]);
  });
});
