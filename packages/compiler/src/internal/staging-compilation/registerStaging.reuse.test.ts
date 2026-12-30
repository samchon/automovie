import type { IAutoMovieStaging } from "@automovie/interface";
import {
  AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsMotionPlaying as Playing,
  AutoMovieKinematicsMotionWriting,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnHeight } from "../test/trial/goalOnHeight";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

test.each([2, 4])("undo retains the preview and findings of %i invalid goals without another inspection", (count) => {
  const rig = createRowRig("shaft", ["axle"]);
  const stage = (end: number): IAutoMovieStaging => ({
    ...TRIAL_SETTING, id: "shafts", end: atMoment("end"),
    bodies: [placeBody("bar", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", end),
      ...Array.from({ length: count }, (_, i) =>
        goalOnHeight("lift-" + i, atMoment("end"), onBody("bar", "absent-" + i), i)),
    ],
  });
  const seen = new Set<object>();
  const repeated: object[] = [];
  const executed: string[] = [];
  using session = new AutoMovieCompiler({
    brands: {
      ...types,
      isMap(item) {
        if (Object.hasOwn(item, "severity")) {
          if (seen.has(item)) repeated.push(item);
          seen.add(item);
        }
        return types.isMap(item);
      },
    },
    observe({ name, type }) {
      if (type === "execute") executed.push(name);
    },
  });
  const staging = stage(1);
  const initial = session.staging.compile({ staging });
  assert.ok(!initial.success && initial.value);
  assert.ok(initial.errors.length >= count);
  assert.ok(seen.size >= count);
  for (const end of [2, 3, 4]) {
    const edited = session.staging.compile({ staging: stage(end) });
    assert.ok(!edited.success && edited.value);
    assert.equal(edited.value.motion.interval.end, end);
    repeated.length = 0;
    executed.length = 0;
    const undo = session.staging.compile({ staging });
    assert.deepEqual(undo, initial);
    assert.ok(!executed.includes("stagingCompilation.playedContent"));
    assert.equal(repeated.length, 0, JSON.stringify({ end, executed, count: repeated.length, first: repeated[0] }));
  }
});

test.each([4, 8])("a demand for one of %i independent hinges survives another hinge's edit", (count) => {
  using lay = vi.spyOn(AutoMovieKinematicsBaseLaying, "revise");
  using check = vi.spyOn(AutoMovieKinematicsBaseChecking, "check");
  using write = vi.spyOn(AutoMovieKinematicsMotionWriting, "write");
  using admit = vi.spyOn(AutoMovieKinematicsRigAdmission, "admit");
  using play = vi.spyOn(AutoMovieKinematicsStagingPlaying, "play");
  const work = () => [lay.mock.calls.length, check.mock.calls.length, write.mock.calls.length];
  const unexpected: object[] = [];
  const rig = createRowRig("shaft", ["axle"]);
  const times = [momentAt("begin", 0), momentAt("crest", 1), momentAt("end", 2)];
  for (const selected of ["barrier", "west-73"]) {
    const names = [selected, ...Array.from({ length: count - 1 }, (_, i) => "part-" + i)];
    for (const reverseBodies of [false, true]) for (const reverseStatements of [false, true]) {
      const bodies = names.map((name) => ({
        ...placeBody(name, rig, {}, true),
        rig: { type: "reference", target: "rig", id: rig.id } as const,
      }));
      if (reverseBodies) bodies.reverse();
      const index = reverseBodies ? count - 1 : 0;
      const stage = (angle: number, other: number, end = 2): IAutoMovieStaging => {
        const bases = names.map((name, i) =>
          baseOf("turn-" + name, name, spanOf(atMoment("begin"), atMoment("end")),
            times.map(({ id }, j) => ({
              at: atMoment(id),
              values: [{ of: "axle", axis: "turn", value: j === 1 ? (i === 0 ? angle : i === 1 ? other : i) : 0, rate: 0 }],
            })),
          ));
        return {
          ...TRIAL_SETTING, id: "shafts", bodies, end: atMoment("end"),
          statements: [times[0]!, times[1]!, momentAt("end", end), ...(reverseStatements ? bases.reverse() : bases)],
        };
      };
      const events: string[] = [];
      using session = new AutoMovieCompiler({
        brands: types,
        observe({ name, type }) {
          if (type === "execute" || type === "service") events.push(name);
        },
      });
      const demand = { outputs: [{ body: selected, channels: ["axle"], links: [] }] };
      const request = { staging: "shafts", demand };
      let original: string | null = null;
      for (const [phase, angle, other] of [
        ["cold", 24, 12], ["other", 24, 12.00001], ["own", 24.00001, 12.00001], ["undo", 24, 12],
      ] as const) {
        events.length = 0;
        const before = work();
        const rigs = admit.mock.calls.length;
        const declaration = stage(angle, other);
        const admitted = session.replace([rig, declaration]);
        assert.ok(admitted.success, JSON.stringify(admitted.success || admitted.errors));
        assert.equal(events.length, 0);
        assert.deepEqual(work(), before);
        const traced = session.trace(() => session.staging.motion(request));
        const result = traced.value;
        assert.ok(traced.dependency.complete && traced.dependency.digest);
        if (phase === "cold") original = traced.dependency.digest;
        else if (phase === "undo") assert.equal(traced.dependency.digest, original);
        else assert.notEqual(traced.dependency.digest, original);
        if (phase === "other" || phase === "own")
          assert.ok(play.mock.calls.at(-1)?.[0].before?.legs?.length, phase);
        assert.ok(result.success);
        const used = work().map((value, i) => value - before[i]!);
        assert.ok(admit.mock.calls.length - rigs <= (phase === "cold" ? 1 : 0));
        for (const name of ["pose", "approach", "flight", "loose", "mass", "report", "clearances"])
          assert.ok(!events.includes("stagingCompilation." + name), name);
        // One symmetric cubic starts and ends at rest. Only its midpoint has peak speed.
        const player = Playing.prepare({ motion: result.value });
        assert.ok(player.success);
        for (const [second, position, rate] of [[1.5, angle / 2, -1.5 * angle], [1, angle, 0], [0.5, angle / 2, 1.5 * angle]] as const) {
          const body = player.value.read({ second, rates: true }).bodies[index]!;
          assert.ok(body.type === "present");
          assert.ok(Math.abs(body.values[0]! - position) < 1e-9);
          assert.ok(Math.abs(body.rates![0]! - rate) < 1e-9);
        }
        for (const [i, body] of result.value.bodies.entries())
          if (i !== index) assert.equal(body.coordinates[0], -1);
        events.length = 0;
        assert.deepEqual(session.trace(() => session.staging.motion(structuredClone(request))), traced);
        assert.equal(events.length, 0);
        assert.deepEqual(work().map((value, i) => value - before[i]!), used);

        using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
        assert.ok(fresh.replace(structuredClone([rig, declaration])).success);
        const start = work();
        const freshResult = fresh.trace(() => fresh.staging.motion(request));
        assert.deepEqual(traced.value, freshResult.value);
        assert.ok(freshResult.dependency.complete);
        if (phase !== "other") assert.deepEqual(traced.dependency, freshResult.dependency);
        const independent = work().map((value, i) => value - start[i]!);
        assert.deepEqual(independent, [1, 1, 1]);
        if (phase === "other") {
          // A fresh solve observes base and motion queries omitted by a reused leg.
          // Compare digests for the same reads under an independent memory budget.
          using matched = new AutoMovieCompiler({ brands: types, capacity: 10_000_000 });
          assert.ok(matched.replace(structuredClone([rig, stage(24, 12)])).success);
          assert.equal(matched.trace(() => matched.staging.motion(request)).dependency.digest, original);
          assert.ok(matched.replace(structuredClone([rig, declaration])).success);
          assert.deepEqual(matched.trace(() => matched.staging.motion(request)), traced);
        }
        // Admission can validate the changed sibling. It cannot change the requested curve.
        const bound = phase === "other" ? 0 : 1;
        if (used.some((n) => n > bound))
          unexpected.push({ selected, reverseBodies, reverseStatements, phase, layCheckWrite: used });
        // The counts are sufficient. Do not keep the past sessions' inputs alive in the spies.
        lay.mockClear();
        check.mockClear();
        write.mockClear();
        admit.mockClear();
        play.mockClear();
      }
      const changed = stage(24, 12, 3);
      for (const missing of [false, true, false]) {
        const rows = missing ? [changed] : [rig, changed];
        using fresh = new AutoMovieCompiler({ brands: types, capacity: 0 });
        assert.ok(fresh.replace(structuredClone(rows)).success);
        assert.ok(session.replace(rows).success);
        const actual = session.trace(() => session.staging.motion(request));
        assert.equal(actual.value.success, !missing);
        assert.deepEqual(actual, fresh.trace(() => fresh.staging.motion(request)));
        if (actual.value.success) assert.equal(actual.value.value.interval.end, 3);
        play.mockClear();
        lay.mockClear();
        check.mockClear();
        write.mockClear();
        admit.mockClear();
      }
    }
  }
  assert.deepEqual(unexpected, []);
});
