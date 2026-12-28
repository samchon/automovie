import type { IAutoMovieStaging, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { read } from "../test/read";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { watchStaging } from "../test/watchStaging";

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
  const calls: { body: string; rounds: number; x: number }[] = [];
  let executed = 0;
  let seen = 0;
  const { compile, database } = watchStaging({
    asked: (name, unit) => {
      if (name === "stagingCompilation.pose") units.push(unit);
    },
    // A record that answers from the cache executes nothing, so an
    // answer without an execution cannot count as a solve.
    observe: ({ type, name }) => {
      if (type === "execute" && name === "stagingCompilation.pose") ++executed;
    },
    watch: ({ solvePose }) => ({
      solvePose: (unit, props) => {
        const before = executed;
        const result = solvePose(unit, props);
        if (executed === before) return result;
        assert.equal(executed, before + 1);
        ++seen;
        assert.ok(result.success);
        assert.equal(props.part.unknowns.length, 1);
        assert.equal(props.costs.length, 6);
        const body = props.staging.bodies[props.part.unknowns[0]!.body]!.id;
        assert.equal(result.value.pose.bodies.length, 1);
        assert.ok(result.value.answers.length > 0);
        assert.ok(result.value.answers.every(({ outcome }) => outcome.type === "met"));
        calls.push({ body, rounds: result.value.rounds, x: result.value.pose.bodies[0]!.root.position.x });
        return result;
      },
    }),
  });
  return {
    units,
    calls,
    compile(staging: IAutoMovieStaging) {
      units.length = 0;
      calls.length = 0;
      const result = read(database, (context) => compile(context, { staging }));
      assert.ok(result.success && result.value);
      assert.equal(executed, seen, "no pose is solved behind the back of the play");
      return result;
    },
    close: () => database.close(),
  };
}

test("independent pose questions reach only the edited root and stop at a settled target", () => {
  for (const count of [2, 4]) {
    const live = session();
    const fresh = session();
    try {
      const first = blocks(count, 1);
      const edit = blocks(count, 1e-8);
      const initial = live.compile(first);
      const names = first.bodies.map(({ id }) => id);
      assert.deepEqual(live.calls.map(({ body }) => body).sort(), names);
      assert.deepEqual(live.units.map((unit) => unit.split("/").at(-1)).sort(), names);
      assert.ok(live.calls.every(({ rounds }) => rounds > 0));
      for (const { body, x } of live.calls)
        assert.ok(Math.abs(x - (names.indexOf(body) + 1)) <= first.tolerance.distance);
      assert.deepEqual(live.compile(structuredClone(first)), initial);
      assert.deepEqual([live.units, live.calls], [[], []]);
      const changed = live.compile(edit);
      assert.notDeepEqual(changed, initial);
      assert.deepEqual(live.units.map((unit) => unit.split("/").at(-1)), ["block0"]);
      assert.deepEqual(live.calls, [{ body: "block0", rounds: 0, x: 0 }]);
      assert.deepEqual(fresh.compile(edit), changed);
      assert.deepEqual(fresh.calls.map(({ body }) => body).sort(), names);
      assert.deepEqual(fresh.calls.filter(({ rounds }) => rounds === 0).map(({ body }) => body), ["block0"]);
      assert.deepEqual(live.compile(first), initial);
      assert.ok(live.units.length <= 1 && live.units.every((unit) => unit.endsWith("/block0")));
      assert.ok(live.calls.length <= 1 && live.calls.every(({ body }) => body === "block0"));
    } finally {
      fresh.close();
      live.close();
    }
  }
});
