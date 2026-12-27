import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingGoal,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMovementJoining,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import { changedBodies } from "./changedBodies";

/** The box goes to a place in a frame after two seconds. */
const reaches = (x: number, within: IAutoMovieFrameReference = TRIAL_WORLD): IAutoMovieStagingGoal => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("half"), onBody("box"), { x, y: 0, z: 1 });
  return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: within } } : goal;
};

/** The drive with some statements, where the cart ends as many metres along its way. */
const play = (statements: readonly IAutoMovieStagingStatement[], metres: number = 4): AutoMovieKinematicsStepPlaying.ITimed => {
  const drive = createDrive(statements);
  return timeStaging({
    ...drive,
    statements: drive.statements.map((one) =>
      one.type === "path" && one.course.type === "points"
        ? { ...one, course: { ...one.course, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: metres } }] } }
        : one,
    ),
  });
};
const changed = (before: AutoMovieKinematicsStepPlaying.ITimed, after: AutoMovieKinematicsStepPlaying.ITimed, second: number, tracked: readonly number[] = []): readonly string[] =>
  [...changedBodies({ before, after, second, tracked })].sort();

describe("The bodies that a decision concerns", (): void => {
  test("a kept body must cover its exact lifetime in either direction", () => {
    const plan = play([]);
    const at = (end: number) => {
      const seconds = new Float64Array([...plan.schedule.seconds, end]);
      return {
        ...plan,
        schedule: { ...plan.schedule, seconds },
        staging: {
          ...plan.staging,
          bodies: plan.staging.bodies.map((body) =>
            body.id === "box" ? { ...body, to: seconds.length - 1 } : body),
        },
      };
    };
    const shorter = at(1.4);
    const longer = at(1.4000000000000004);
    assert.deepEqual(changed(shorter, longer, 1), ["box"]);
    assert.deepEqual(changed(longer, shorter, 1), ["box"]);
    assert.deepEqual(changed(shorter, at(1.4), 1), []);
    assert.deepEqual(changed(shorter, longer, 2), []);
  });

  test("one whose wish is another one begins anew, and the others go on", (): void => {
    assert.deepEqual(changed(play([reaches(1)]), play([reaches(2)]), 1), ["box"]);
  });

  test("a statement that comes or goes concerns its body as long as it lies behind the second", (): void => {
    const [without, whole] = [play([]), play([reaches(2)])];
    assert.deepEqual(changed(without, whole, 1), ["box"]);
    assert.deepEqual(changed(whole, without, 1), ["box"]);
    assert.deepEqual(changed(without, whole, 3), []);
  });

  test("numbers that move and a moment that nobody uses concern nobody", (): void => {
    assert.deepEqual(changed(play([reaches(1)]), play([momentAt("unused", 3), reaches(1)]), 1), []);
  });

  test("who reads a body that changes begins anew too", (): void => {
    const follows = reaches(1, onBody("cart"));
    assert.deepEqual(changed(play([follows]), play([follows], 3), 1), ["box", "cart"]);
    assert.deepEqual(changed(play([reaches(1)]), play([reaches(1)], 3), 1), ["cart"]);
  });

  test("a frame of another movement counts when that has changed", (): void => {
    const plan = play([reaches(1)]);
    assert.deepEqual(changed(plan, plan, 1, [plan.staging.statements.length - 1]), ["box"]);
  });

  test("a decision visits each group membership at most once to index and once to propagate", (): void => {
    const trials: { size: number; reverse: boolean; reads: number; edges: number; steps: number }[] = [];
    for (const size of [8, 16]) {
      const drive = createDrive([reaches(1)]);
      const sample = drive.bodies[2]!;
      assert.ok(sample.rig.type === "rig");
      const rig = sample.rig;
      const names = Array.from({ length: size }, (_, index) => `member-${index}`);
      const plan = timeStaging({
        ...drive,
        bodies: [...drive.bodies, ...names.map((id) => ({ ...sample, id, rig: { ...rig, id } }))],
      });
      for (const reverse of [false, true]) {
        let reads: number = 0;
        let edges: number = 0;
        const groups = names.map((name, index) => {
          const pair = [names[index - 1] ?? "box", name];
          return new Proxy(pair, {
            get(target, key, receiver) {
              if (key === "0" || key === "1") ++reads;
              return Reflect.get(target, key, receiver);
            },
          });
        });
        const steps = plan.steps.map((step) => ({
          ...step,
          get after() {
            ++edges;
            return step.after;
          },
        }));
        const together = reverse ? groups.reverse() : groups;
        const affected = changedBodies({
          before: plan, after: { ...plan, steps }, second: 1, tracked: [], begun: ["box"],
          together: [...together, ["cart", "crate"]],
        });
        assert.deepEqual(affected, new Set(["box", ...names]));
        trials.push({ size, reverse, reads, edges, steps: steps.length });
      }
    }
    assert.ok(trials.every(({ reads, size, steps, edges }) => reads <= 4 * size && edges <= 2 * steps), JSON.stringify(trials));
    for (const { reads, size, steps, edges } of trials)
      assert.deepEqual([reads, edges], [2 * size, steps]);
  });

  test("a cloned decision reads each changed declaration once and never reopens a retained one", (): void => {
    for (const count of [8, 16]) {
      const stages = Array.from({ length: count }, (_, index) => ({
        ...reaches(index), id: `target-${index}`,
      }));
      const plan = play(stages);
      let visits = 0;
      const wrap = (source: typeof plan): typeof plan => ({
        ...source,
        staging: {
          ...source.staging,
          statements: source.staging.statements.map((entry) => {
            if (entry.statement.type !== "goal") return entry;
            return {
              ...entry,
              statement: new Proxy(entry.statement, {
                ownKeys(target) {
                  ++visits;
                  return Reflect.ownKeys(target);
                },
              }),
            };
          }),
        },
      });
      const earlier = wrap(plan);
      assert.deepEqual(changed(earlier, earlier, 1), []);
      assert.equal(visits, 0);
      assert.deepEqual(changed(earlier, wrap(play(structuredClone(stages))), 1), []);
      assert.equal(visits, 2 * count);
      visits = 0;
      const altered = stages.map((goal, index) =>
        index === 0 ? { ...reaches(-0), id: goal.id } : goal);
      assert.deepEqual(changed(earlier, wrap(play(altered)), 1), ["box"]);
      assert.equal(visits, 2 * count);
    }
  });

  test("source key order alone does not invalidate a body, but a signed-zero edit remains observable", (): void => {
    const goal = reaches(0);
    const { type, ...fields } = goal;
    const first = play([goal]);
    assert.deepEqual([
      changed(first, play([{ ...fields, type }]), 1),
      changed(first, play([reaches(-0)]), 1),
      changed(first, play([reaches(-0)]), 3),
    ], [[], ["box"], []]);
  });

  test("a shared member activates later groups and readers but never an independent predecessor", (): void => {
    const plan = play([reaches(1, onBody("cart"))]);
    const source = plan.staging.bodies.map(({ id }) => id);
    for (const [prior, middle, last] of [["cart", "box", "crate"], ["crate", "cart", "box"]] as const) {
      const step = plan.steps[0]!;
      const stretch = step.stretches[0]!;
      const steps = [prior, middle, last].map((id, index) => ({
        ...step, stretches: [{ ...stretch, body: source.indexOf(id) }],
        after: index === 1 ? Int32Array.of(0) : new Int32Array(),
      }));
      const changedFrom = (body: string) => changedBodies({
        before: plan, after: { ...plan, steps }, second: 1, tracked: [], begun: [body],
        together: [[last, middle], [middle, last], [prior, prior]],
      });
      assert.deepEqual(changedFrom(prior), new Set([prior, middle, last]));
      assert.deepEqual(changedFrom(middle), new Set([middle, last]));
      assert.deepEqual(changedFrom(last), new Set([middle, last]));
    }
  });

  test("things that move by themselves begin anew with what leads them, and what reads them does with them", (): void => {
    const plan = play([reaches(1)]);
    const [cart, crate, box] = ["cart", "crate", "box"].map((id) => plan.staging.bodies.findIndex((one) => one.id === id));
    const stretch = plan.steps.flatMap(({ stretches }) => stretches)[0]!;
    const stepOf = (body: number, after: Int32Array) => ({ stretches: [{ ...stretch, body }], runs: [], after });
    // The crate is run behind the cart, and the box reads the run.
    const steps = [
      stepOf(cart!, new Int32Array(0)),
      { stretches: [], runs: [{ request: 0, from: 0, to: 1 }], after: Int32Array.of(0) },
      stepOf(box!, Int32Array.of(1)),
    ];
    const requests = [{ from: 0, to: 1, leaders: Int32Array.of(cart!), readers: Int32Array.of(box!), members: [{ part: { body: crate!, link: null, loose: null }, from: 0, to: 1 }] }];
    const begins = (id: string): readonly string[] =>
      [...changedBodies({ before: plan, after: { ...plan, steps, requests }, second: 1, tracked: [], begun: [id] })].sort();
    assert.deepEqual([begins("cart"), begins("crate"), begins("box")], [["box", "cart", "crate"], ["box", "crate"], ["box"]]);
    // A run of the plan before has read others too.
    const led = [{ bodies: ["crate"], leaders: ["box"] }];
    const again = (id: string): readonly string[] => [...changedBodies({ before: plan, after: plan, second: 1, tracked: [], begun: [id], led })].sort();
    assert.deepEqual([again("box"), again("crate")], [["box", "crate"], ["crate"]]);
  });

  test("one that begins anew for another reason takes along what is worked out together with it", (): void => {
    const plan = play([reaches(1)]);
    const begins = (together: readonly (readonly string[])[], begun: readonly string[] = ["box"]): readonly string[] =>
      [...changedBodies({ before: plan, after: plan, second: 1, tracked: [], begun, together })].sort();
    assert.deepEqual([begins([]), begins([["box", "crate"]]), begins([["box", "crate"]], [])], [["box"], ["box", "crate"], []]);
    // A group reaches as far as the groups of its members.
    assert.deepEqual(begins([["cart", "crate"], ["box", "crate"]]), ["box", "cart", "crate"]);
  });
});

describe("The movement that is finished at a second", (): void => {
  /** One coordinate that rises by a metre each second. */
  const pieces = (body: number, start: number, end: number): IAutoMovieResolvedPieces => ({
    body, interval: { start, end }, holder: -1, place: null, attitude: null, still: Float64Array.of(start),
    coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(start, 1, 0, 0) }],
  });
  const all: readonly IAutoMovieResolvedPieces[] = [pieces(0, 0, 1), pieces(0, 1, 3), pieces(0, 3, 4), pieces(1, 0, 4)];
  const mass = { phase: 0, mass: 1, centre: { kind: "place", width: 3, times: Float64Array.of(0, 4), coefficients: new Float64Array(12) }, load: null } as const;
  const movement: AutoMovieKinematicsStepPlaying.IMovement = {
    stated: all, corrections: all, raised: all, moved: [], pieces: all, led: [{ body: 0, interval: { start: 0, end: 4 } }, { body: 1, interval: { start: 0, end: 4 } }],
    masses: [{ ...mass, bodies: Int32Array.of(0, 1), interval: { start: 1, end: 4 } }, { ...mass, bodies: Int32Array.of(1), interval: { start: 0, end: 4 } }],
    added: { statements: [], seconds: new Float64Array(0), below: [], follows: [], pieces: [], parts: [], tolerances: [], frames: [], findings: [] },
    taken: [{ body: 0, coordinate: 0, second: 1 }, { body: 0, coordinate: 0, second: 3 }, { body: 1, coordinate: 0, second: 3 }], slips: [], runs: [], outside: AutoMovieKinematicsMovementJoining.EMPTY_OUTSIDE,
  };

  test("each layer of the bodies ends there without another value, and the others go on", (): void => {
    const finished = AutoMovieKinematicsStepPlaying.finish(movement, new Set([0]), 2);
    for (const layer of [finished.stated, finished.corrections, finished.raised, finished.pieces]) {
      assert.deepEqual(layer.map(({ body, interval }) => [body, interval.start, interval.end]), [[0, 0, 1], [0, 1, 2], [1, 0, 4]]);
      assert.deepEqual([layer[0], layer[2]], [all[0], all[3]]);
      assert.deepEqual(layer[1]!.coordinates[0]!.coefficients, Float64Array.of(1, 1, 0, 0));
    }
    assert.deepEqual(finished.led.map(({ interval }) => interval.end), [2, 4]);
    assert.deepEqual(finished.masses.map(({ interval }) => interval.end), [2, 4]);
    assert.deepEqual(finished.taken, [movement.taken[0], movement.taken[2]]);
    assert.equal(finished.added, movement.added);
  });

  test("a leg without length keeps nothing of them", (): void => {
    assert.deepEqual(AutoMovieKinematicsStepPlaying.finish(movement, new Set([0]), 0).pieces, [all[3]]);
  });
});
