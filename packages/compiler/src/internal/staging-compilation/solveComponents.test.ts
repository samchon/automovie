import type { IAutoMovieStaging, IAutoMovieStagingGoal } from "@automovie/interface";
import { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";

function blocks(count: number, first: number): IAutoMovieStaging {
  const bodies = Array.from({ length: count }, (_, index) => {
    const id = `block${index}`;
    return placeBody(id, createBlockRig({
      id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
    }));
  });
  return {
    ...TRIAL_SETTING, id: "separate", gravity: { x: 0, y: 0, z: 0 }, bodies, end: atMoment("end"),
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      // A frame goal would put its root at the target before the search.
      // A signed distance makes the solver do the translation itself.
      ...bodies.map(({ id }, index): IAutoMovieStagingGoal => {
        const x = index === 0 ? first : index + 1;
        return {
          type: "goal", id: `place${index}`, when: { type: "moment", at: atMoment("end") },
          aim: {
            type: "measure", within: { least: x, most: x },
            measure: { type: "distance", from: TRIAL_WORLD, to: onBody(id), along: { x: 1, y: 0, z: 0 } },
          },
        };
      }),
    ],
  };
}

function session() {
  const units: string[] = [];
  const db = createDatabase();
  const records = AutoMovieCompilerRecording.create({ registry: db });
  const compile = AutoMovieCompilerStagingCompilation.install({
    records: {
      record: (definition) => {
        const call = records.record(definition);
        return (context, input) => {
          if (definition.name === "stagingCompilation.pose")
            units.push(definition.identity!(input));
          return call(context, input);
        };
      },
    },
    rig: () => assert.fail("All rigs are inline."),
  });
  return {
    units,
    compile(staging: IAutoMovieStaging) {
      units.length = 0;
      const result = read(db, (context) => compile(context, { staging }));
      assert.ok(result.success && result.value);
      return result;
    },
    close: () => db.close(),
  };
}

test("independent pose questions reach only the edited root and stop at a settled target", () => {
  const bind = AutoMovieKinematicsPoseSolve.bind;
  const calls: { body: string; rounds: number; x: number }[] = [];
  // Observe the solver after both recording and surface preparation. A
  // cache hit or an unanswered request cannot count as a solve.
  const spy = vi.spyOn(AutoMovieKinematicsPoseSolve, "bind").mockImplementation((options) => {
    const solve = bind(options);
    return (props) => {
      const result = solve(props);
      assert.ok(result.success);
      assert.equal(props.part.unknowns.length, 1);
      assert.equal(props.costs.length, 6);
      const body = props.staging.bodies[props.part.unknowns[0]!.body]!.id;
      assert.equal(result.value.pose.bodies.length, 1);
      assert.ok(result.value.answers.length > 0);
      assert.ok(result.value.answers.every(({ outcome }) => outcome.type === "met"));
      calls.push({ body, rounds: result.value.rounds, x: result.value.pose.bodies[0]!.root.position.x });
      return result;
    };
  });
  try {
    for (const count of [2, 4]) {
      const live = session();
      const fresh = session();
      try {
        const first = blocks(count, 1);
        const edit = blocks(count, 1e-8);
        calls.length = 0;
        const initial = live.compile(first);
        const names = first.bodies.map(({ id }) => id);
        assert.deepEqual(calls.map(({ body }) => body).sort(), names);
        assert.deepEqual(live.units.map((unit) => unit.split("/").at(-1)).sort(), names);
        assert.ok(calls.every(({ rounds }) => rounds > 0));
        for (const { body, x } of calls)
          assert.ok(Math.abs(x - (names.indexOf(body) + 1)) <= first.tolerance.distance);
        calls.length = 0;
        assert.deepEqual(live.compile(structuredClone(first)), initial);
        assert.deepEqual([live.units, calls], [[], []]);
        const changed = live.compile(edit);
        assert.notDeepEqual(changed, initial);
        assert.deepEqual(live.units.map((unit) => unit.split("/").at(-1)), ["block0"]);
        assert.deepEqual(calls, [{ body: "block0", rounds: 0, x: 0 }]);
        calls.length = 0;
        assert.deepEqual(fresh.compile(edit), changed);
        assert.deepEqual(calls.map(({ body }) => body).sort(), names);
        assert.deepEqual(calls.filter(({ rounds }) => rounds === 0).map(({ body }) => body), ["block0"]);
        calls.length = 0;
        assert.deepEqual(live.compile(first), initial);
        assert.ok(live.units.length <= 1 && live.units.every((unit) => unit.endsWith("/block0")));
        assert.ok(calls.length <= 1 && calls.every(({ body }) => body === "block0"));
      } finally {
        fresh.close();
        live.close();
      }
    }
  } finally {
    spy.mockRestore();
  }
});
