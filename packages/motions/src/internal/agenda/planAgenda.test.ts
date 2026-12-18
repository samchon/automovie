import assert from "node:assert/strict";
import type {
  IAutoMovieError,
  IAutoMovieMotionAgenda,
  IAutoMovieMotionAgendaPlan,
  IAutoMovieResult,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { planAgenda } from "./planAgenda";

describe("planAgenda", (): void => {
  /** No walk reaches the back room. */
  const BLOCKED: IAutoMovieError = toHumanMotionError({
    kind: "parameter", axis: "to", value: "back", reason: "no route", fix: "open a door",
  });

  /** Every walk takes two seconds, except into the back room. */
  function leg(
    _subject: string,
    _from: string,
    to: string,
  ): IAutoMovieResult<number, IAutoMovieError, null> {
    return to === "back"
      ? { success: false, value: null, errors: [BLOCKED] }
      : { success: true, value: 2 };
  }

  /**
   * A counter serving one, open until 10 s and again from 15 s; an exit
   * serving two; a back room nobody reaches; a kiosk that never opens. The
   * tray lies on the counter.
   */
  const STATIONS: IAutoMovieMotionAgenda.IStation[] = [
    { id: "counter", capacity: 1, open: [{ start: 0, end: 10 }, { start: 15, end: 40 }] },
    { id: "exit", capacity: 2, open: [{ start: 0, end: 100 }] },
    { id: "back", capacity: 1, open: [{ start: 0, end: 100 }] },
    { id: "kiosk", capacity: 1, open: [] },
  ];

  function plan(actors: IAutoMovieMotionAgenda.IActor[]): IAutoMovieMotionAgendaPlan {
    const result = planAgenda({ stations: STATIONS, actors, objects: { tray: "counter" } }, leg);
    assert.ok(result.success, JSON.stringify(result));
    return result.value;
  }

  const A: IAutoMovieMotionAgenda.IActor = {
    subject: "a", from: "door", start: 0,
    jobs: [{ type: "carry", object: "tray", from: "counter", to: "exit", dwell: 3 }],
  };
  const B: IAutoMovieMotionAgenda.IActor = {
    subject: "b", from: "door", start: 0, jobs: [{ type: "visit", station: "counter", dwell: 4 }],
  };
  const W: IAutoMovieMotionAgenda.IActor = {
    subject: "w", from: "street", start: 0, jobs: [{ type: "patrol", route: ["s1", "s2"], repetitions: 2 }],
  };

  test("serves the counter one at a time and moves the tray with its one owner", (): void => {
    const value: IAutoMovieMotionAgendaPlan = plan([A, B, W]);
    // Both reach the counter at 2 s. "a" first takes the tray, an event of
    // its own, so "b" requests the counter first and is served until 6 s;
    // "a" is served next, from 6 s to 9 s.
    assert.deepEqual(value.actors[0]!.jobs, [{
      job: 0, type: "carry", status: "done", start: 0, end: 14,
      legs: [
        { from: "door", to: "counter", start: 0, end: 2 },
        { from: "counter", to: "exit", start: 9, end: 11 },
      ],
      stays: [
        { station: "counter", arrive: 2, start: 6, end: 9 },
        { station: "exit", arrive: 11, start: 11, end: 14 },
      ],
    }]);
    assert.deepEqual(value.actors[1]!.jobs, [{
      job: 0, type: "visit", status: "done", start: 0, end: 6,
      legs: [{ from: "door", to: "counter", start: 0, end: 2 }],
      stays: [{ station: "counter", arrive: 2, start: 2, end: 6 }],
    }]);
    // The walker leaves for s1, then walks s2, s1 twice: five walks.
    const patrol = value.actors[2]!.jobs[0]!;
    assert.ok(patrol.status === "done");
    assert.deepEqual(
      patrol.legs.map(({ to, start, end }) => [to, start, end]),
      [["s1", 0, 2], ["s2", 2, 4], ["s1", 4, 6], ["s2", 6, 8], ["s1", 8, 10]],
    );
    assert.deepEqual(value.reservations, [
      { station: "counter", subject: "b", job: 0, start: 2, end: 6 },
      { station: "counter", subject: "a", job: 0, start: 6, end: 9 },
      { station: "exit", subject: "a", job: 0, start: 11, end: 14 },
    ]);
    assert.deepEqual(value.owners, [{ object: "tray", subject: "a", job: 0, start: 2, end: 14 }]);
    // Walks: two for "a", one for "b", five for "w". Grant attempts: "b" at
    // 2 s; "a" at 2 s (full) and at 6 s; "a" at the exit.
    assert.deepEqual(value.counts, { legs: 8, checks: 4 });
    // No job queues, so no station publishes releases.
    assert.deepEqual(value.releases, {});
  });

  test("serves a line first in, first out and publishes each release", (): void => {
    const queue = (subject: string): IAutoMovieMotionAgenda.IActor => ({
      subject, from: "door", start: 0, jobs: [{ type: "queue", station: "counter", dwell: 2 }],
    });
    // "b" visits the exit, which no queue names.
    const value: IAutoMovieMotionAgendaPlan = plan([
      queue("q3"), queue("q1"), queue("q2"),
      { subject: "b", from: "door", start: 0, jobs: [{ type: "visit", station: "exit", dwell: 1 }] },
    ]);
    // All three join the line at 2 s, in process order, which is subject
    // order; each leaves the head as its two-second service begins.
    assert.deepEqual(
      value.actors.slice(0, 3).map(({ subject, jobs }) => {
        const job = jobs[0]!;
        assert.ok(job.status === "done");
        return [subject, job.type, job.stays];
      }),
      [
        ["q3", "queue", [{ station: "counter", arrive: 2, start: 6, end: 8 }]],
        ["q1", "queue", [{ station: "counter", arrive: 2, start: 2, end: 4 }]],
        ["q2", "queue", [{ station: "counter", arrive: 2, start: 4, end: 6 }]],
      ],
    );
    assert.deepEqual(value.releases, {
      counter: {
        instants: [
          { label: "release", time: 2 },
          { label: "release", time: 4 },
          { label: "release", time: 6 },
        ],
      },
    });
  });

  test("refuses a queue at an unknown station or with no service time", (): void => {
    const result = planAgenda(
      {
        stations: STATIONS,
        actors: [{
          subject: "q", from: "door", start: 0,
          jobs: [
            { type: "queue", station: "nowhere", dwell: 2 },
            { type: "queue", station: "counter", dwell: 0 },
          ],
        }],
        objects: {},
      },
      leg,
    );
    assert.equal(result.success, false);
    assert.deepEqual(
      result.success ? [] : result.errors.map(({ path }) => path),
      ["actors[0].jobs[0].station", "actors[0].jobs[1].dwell"],
    );
  });

  test("refuses a walk the leg reader times as negative, as data", (): void => {
    const value = planAgenda(
      { stations: STATIONS, actors: [B], objects: {} },
      (): IAutoMovieResult<number, IAutoMovieError, null> => ({ success: true, value: -1 }),
    );
    assert.ok(value.success);
    const job = value.value.actors[0]!.jobs[0]!;
    assert.ok(job.status === "failed" && job.cause.kind === "unreachable");
    assert.deepEqual([job.cause.from, job.cause.to, job.cause.at], ["door", "counter", 0]);
    assert.equal(job.cause.errors.length, 1);
    assert.deepEqual(value.value.reservations, []);
  });

  test("waits through the closing, fails a job by name and leaves the others planned", (): void => {
    const C: IAutoMovieMotionAgenda.IActor = {
      subject: "c", from: "door", start: 9, jobs: [{ type: "visit", station: "counter", dwell: 4 }],
    };
    const D: IAutoMovieMotionAgenda.IActor = {
      subject: "d", from: "door", start: 0,
      jobs: [
        { type: "visit", station: "back", dwell: 1 },
        { type: "visit", station: "exit", dwell: 1 },
      ],
    };
    const E: IAutoMovieMotionAgenda.IActor = {
      subject: "e", from: "door", start: 0,
      jobs: [{ type: "carry", object: "tray", from: "counter", to: "exit", dwell: 1 }],
    };
    const K: IAutoMovieMotionAgenda.IActor = {
      subject: "k", from: "door", start: 0, jobs: [{ type: "visit", station: "kiosk", dwell: 1 }],
    };
    const value: IAutoMovieMotionAgendaPlan = plan([A, B, C, D, E, K]);
    const jobs = (subject: string): readonly IAutoMovieMotionAgendaPlan.IJob[] =>
      value.actors.find((actor) => actor.subject === subject)!.jobs;
    // "c" reaches the counter at 11 s, after it closed at 10 s, and waits for
    // the reopening at 15 s.
    assert.deepEqual((jobs("c")[0] as IAutoMovieMotionAgendaPlan.IDone).stays, [
      { station: "counter", arrive: 11, start: 15, end: 19 },
    ]);
    assert.deepEqual(jobs("d"), [
      {
        job: 0, type: "visit", status: "failed",
        cause: { kind: "unreachable", from: "door", to: "back", at: 0, errors: [BLOCKED] },
      },
      { job: 1, type: "visit", status: "failed", cause: { kind: "after", job: 0 } },
    ]);
    // "e" waits while "a" holds the tray, then finds it at the exit.
    assert.deepEqual(jobs("e"), [{
      job: 0, type: "carry", status: "failed", cause: { kind: "elsewhere", object: "tray", at: "exit" },
    }]);
    assert.deepEqual(jobs("k"), [{
      job: 0, type: "visit", status: "failed", cause: { kind: "closed", station: "kiosk", arrive: 2 },
    }]);
    // The others are planned as before, and the tray still has one owner.
    assert.equal(jobs("a")[0]!.status, "done");
    assert.equal(jobs("b")[0]!.status, "done");
    assert.deepEqual(value.owners, [{ object: "tray", subject: "a", job: 0, start: 2, end: 14 }]);
    for (const station of ["counter", "exit"]) {
      const stays = value.reservations.filter((stay) => stay.station === station);
      const capacity: number = STATIONS.find(({ id }) => id === station)!.capacity;
      for (const { start } of stays)
        assert.ok(
          stays.filter((other) => other.start <= start && start < other.end).length <= capacity,
          `${station} at ${start}`,
        );
    }

    // The same agenda in another actor order plans every actor the same way.
    const shuffled: IAutoMovieMotionAgendaPlan = plan([K, E, D, C, B, A]);
    for (const actor of value.actors)
      assert.deepEqual(
        shuffled.actors.find(({ subject }) => subject === actor.subject),
        actor,
      );
    assert.deepEqual(shuffled.reservations, value.reservations);
    assert.deepEqual(shuffled.owners, value.owners);
  });

  test("keeps a carried object for good when its carry fails after the take", (): void => {
    const lost: IAutoMovieMotionAgenda.IActor = {
      subject: "a", from: "door", start: 0,
      jobs: [{ type: "carry", object: "tray", from: "counter", to: "kiosk", dwell: 1 }],
    };
    const next: IAutoMovieMotionAgenda.IActor = {
      subject: "b", from: "door", start: 0,
      jobs: [{ type: "carry", object: "tray", from: "counter", to: "exit", dwell: 1 }],
    };
    const value: IAutoMovieMotionAgendaPlan = plan([lost, next]);
    assert.deepEqual(value.actors[0]!.jobs, [{
      job: 0, type: "carry", status: "failed", cause: { kind: "closed", station: "kiosk", arrive: 5 },
    }]);
    assert.deepEqual(value.actors[1]!.jobs, [{
      job: 0, type: "carry", status: "failed", cause: { kind: "held", object: "tray", subject: "a" },
    }]);
    assert.deepEqual(value.owners, [{ object: "tray", subject: "a", job: 0, start: 2, end: null }]);
  });

  test("refuses an unbounded loop, an unknown station and opening hours out of order", (): void => {
    const result = planAgenda(
      {
        stations: [{ id: "counter", capacity: 1, open: [{ start: 5, end: 9 }, { start: 0, end: 3 }] }],
        objects: {},
        actors: [{
          subject: "w", from: "street", start: 0,
          jobs: [
            { type: "patrol", route: ["s1", "s2"], repetitions: Infinity },
            { type: "visit", station: "bar", dwell: 1 },
          ],
        }],
      },
      leg,
    );
    assert.equal(result.success, false);
    assert.deepEqual(
      result.success ? [] : result.errors.map(({ path }) => path),
      ["stations[0].open[1]", "actors[0].jobs[0].repetitions", "actors[0].jobs[1].station"],
    );
  });
});
