import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { withTimed } from "../test/trial/withTimed";
import { solveSecond } from "./solveSecond";

test("a named end moves only the connected joints while the support stays", (): void => {
  const rounds = [];
  for (const law of ["pass", "solid"] as const) for (const named of [true, false]) {
    const pair = [4, 8].map((count) => {
      const arm = createReachRig("arm", ["y"], 1, -5);
      const outer = arm.links[1]!;
      const pad = createBlockRig({
        id: "pad", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null,
        sites: [{ id: "mark", frame: { ...TRIAL_ORIGIN, position: { x: -0.11, y: 0, z: 0 } } }],
      });
      const withBranches = (rig: IAutoMovieRig, side: number): IAutoMovieRig => {
        const root = rig.links[0]!;
        const material = rig.materials?.[0];
        assert.ok(material !== undefined, "the distant branches use the rig's material");
        const branches = Array.from({ length: count }, (_, i) => ({
          ...root, id: `branch${i}`,
          solids: [{ kind: "sphere" as const, id: `end${i}`, material: material.id,
            radius: 0.05, transform: TRIAL_ORIGIN }],
        }));
        return {
          ...rig, links: [...rig.links, ...branches],
          joints: [...(rig.joints ?? []), ...branches.map(({ id }, i) => ({
            ...arm.joints![0]!, id: `joint${i}`, parent: root.id, child: id,
            frame: { ...TRIAL_ORIGIN, position: { x: side * (3 + i), y: 0, z: 0 } },
          }))],
        };
      };
      const target = goalOnPlace("arrive", atMoment("end"), onBody("arm", "tip"), TRIAL_ORIGIN.position);
      assert.ok(target.aim.type === "frame");
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "approach", end: atMoment("end"),
        bodies: [
          placeBody("arm", withBranches({ ...arm, links: [arm.links[0]!, {
            ...outer, solids: [{ kind: "sphere", id: "contact", material: "steel", radius: 0.05,
              transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } }],
          }] }, -1), {}, true),
          placeBody("pad", withBranches(pad, 1),
            { place: { ...TRIAL_ORIGIN, position: { x: 0.11, y: 0, z: 1 } } }, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("end", 1),
          { ...target, aim: { ...target.aim, in: onBody("pad", "mark") } },
          { type: "relation", id: "support", during: spanOf(atMoment("begin")),
            meet: "frames", a: TRIAL_WORLD, b: onBody("arm") },
          { type: "meeting", id: "touch", during: spanOf(atMoment("begin")),
            law: law === "pass" ? { type: law } : { type: law, depth: 0 },
            a: named ? { bodies: ["arm"], only: [{ body: "arm", part: "h0Link" }] } : { bodies: ["arm"] },
            b: named ? { bodies: ["pad"], only: [{ body: "pad", part: "padBody" }] } : { bodies: ["pad"] } },
        ],
      });
      const { pieces } = acceptStaged(layBase(timed));
      const stats = { prepared: 0, readers: 0, samples: 0, candidates: 0, ordered: 0, solves: 0, pairs: 0, support: 0 };
      const { passes, staging } = timed;
      const knot = acceptStaged(solveSecond({ ...timed, passes: {
        ...passes,
        prepareClearance: (...args) => { ++stats.prepared; return passes.prepareClearance(...args); },
        readClearances: (props) => {
          ++stats.readers;
          const reader = passes.readClearances(props);
          return { ...reader, at: (query) => {
            ++stats.samples;
            const found = reader.at(query);
            stats.candidates += found.pairs.length;
            return found;
          } };
        },
        orderSolve: (props) => {
          ++stats.ordered;
          stats.support += props.active.filter((i) => staging.statements[i]!.statement.type === "relation").length;
          return passes.orderSolve(props);
        },
        solvePose: (name, props) => {
          ++stats.solves;
          stats.pairs += props.solids?.pairs.length ?? 0;
          return passes.solvePose(name, props);
        },
      } }, {
        unit: "arrive", second: 1, pieces, solved: [], stated: () => true,
        open: staging.bodies.map(({ rig }, body) => ({
          body, root: false, coordinates: Int32Array.from(rig.coordinates.keys()),
        })),
      }));
      const parts = knot.asked.map(({ unknowns }) =>
        unknowns.map(({ body, root, coordinates }) => [body, root, [...coordinates]]));
      const answers = knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type));
      const angle = knot.pose.bodies[0]!.values[0]!;
      return { stats, parts, answers, angle };
    });
    rounds.push({ law, pair });
  }
  for (const { law, pair } of rounds) {
    for (const { stats, parts, answers, angle } of pair) {
      assert.deepEqual(parts, [[[0, false, [0]]]]);
      assert.ok(answers.length > 0 && answers.every((type) => type === "met"));
      near(angle, 0, TRIAL_SETTING.tolerance.angle, "the end reaches the spot");
      assert.equal(stats.ordered, 1);
      assert.equal(stats.support, 1);
      assert.equal(stats.solves, 1);
      assert.ok(stats.prepared <= 1 && stats.readers <= 1 && stats.samples <= 1);
      assert.equal(stats.candidates, law === "solid" ? 1 : 0);
      assert.equal(stats.pairs, law === "solid" ? 1 : 0);
    }
    assert.deepEqual(pair[0], pair[1]);
  }
});

test("a held measure repeats one pose question until its input or bound changes", (): void => {
  const goal = goalOnValue({ id: "bend", at: atMoment("middle"), body: "arm", of: "h0", axis: "turn", value: 20, spread: 0 });
  assert.ok(goal.aim.type === "measure");
  const rising = { keys: [{ at: atMoment("middle"), value: 20 }, { at: atMoment("end"), value: 40 }] };
  for (const least of [20, rising]) {
    withTimed({
      ...TRIAL_SETTING, id: "hold", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        {
          ...goal, when: { type: "interval", from: atMoment("middle"), to: null },
          aim: { ...goal.aim, within: { least } },
        },
      ],
    }, (timed) => {
      const { pieces } = acceptStaged(layBase(timed));
      const requests: Parameters<typeof timed.passes.solvePose>[] = [];
      const solve = (second: number, angle: number) => acceptStaged(solveSecond({
        ...timed,
        passes: {
          ...timed.passes,
          solvePose: (...args) => {
            requests.push(args);
            return timed.passes.solvePose(...args);
          },
        },
      }, {
        unit: `hold/${second}`, second, pieces, solved: [], stated: () => true,
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(angle), rates: null, velocity: null,
        }] },
      }));
      const start = solve(1, 0);
      const end = solve(2, 0);
      const changed = solve(2, 60);
      assert.equal(requests.length, 3);
      assert.deepEqual([start.second, end.second], [1, 2]);
      assert.notDeepEqual(requests[1], requests[2]);
      assert.notDeepEqual(end.pose, changed.pose);
      if (typeof least === "number") {
        assert.deepEqual(requests[0], requests[1]);
        assert.deepEqual(start.pose, end.pose);
        assert.deepEqual(start.parts, end.parts);
      } else {
        assert.notDeepEqual(requests[0], requests[1]);
        assert.ok(start.pose.bodies[0]!.values[0]! < end.pose.bodies[0]!.values[0]!);
      }
    });
  }
});

test("equal measures at separate moments keep their own pose records", (): void => {
  const moments = ["middle", "end"];
  withTimed({
    ...TRIAL_SETTING, id: "poses", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0),
      ...moments.flatMap((id, index) => [
        momentAt(id, index + 1),
        goalOnValue({ id: id + "Goal", at: atMoment(id), body: "arm", of: "h0", axis: "turn", value: 20, spread: 0 }),
      ]),
    ],
  }, (timed) => {
    const { pieces } = acceptStaged(layBase(timed));
    const units: string[] = [];
    for (const [index, id] of moments.entries()) {
      const answer = acceptStaged(solveSecond({
        ...timed,
        passes: {
          ...timed.passes,
          solvePose: (unit, asked) => {
            units.push(unit);
            return timed.passes.solvePose(unit, asked);
          },
        },
      }, {
        unit: `poses/${id}`, second: index + 1, pieces, solved: [], stated: () => true,
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0), rates: null, velocity: null,
        }] },
      }));
      assert.equal(answer.second, index + 1);
      assert.deepEqual(answer.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)), ["met"]);
    }
    assert.deepEqual(units, ["poses/middle/arm", "poses/end/arm"]);
  });
});

test("a hinge at its stop can leave inward only on a one-sided solve", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "stop", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: ["begin", "middle", "end"].flatMap((id, second) => [
      momentAt(id, second),
      goalOnValue({ id: id + "Goal", at: atMoment(id), body: "arm", of: "h0", axis: "turn", value: 169, spread: 2 }),
    ]),
  }, (timed) => {
    const { pieces } = acceptStaged(layBase(timed));
    const rate = (second: number, rated?: AutoMovieCompilerSide): number =>
      acceptStaged(solveSecond(timed, {
        unit: "stop", second, pieces, solved: [], stated: () => true,
        ...(rated === undefined ? {} : { rated }),
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(170), rates: Float64Array.of(-10),
          velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
        }] },
      })).pose.bodies[0]!.rates![0]!;
    near(rate(0), -10, 1e-9, "begin");
    near(rate(1, "right"), -10, 1e-9, "one side");
    near(rate(1), 0, 1e-9, "common rate");
  });
});

test("a delayed measure keeps its physical clock even when its bounds and near pose stand", (): void => {
  const timed = timeStaging(createDrive([{
    type: "goal", id: "lag", when: spanOf(atMoment("half")),
    aim: {
      type: "measure",
      measure: {
        type: "distance", from: { type: "delayed", frame: onBody("cart"), seconds: 1 },
        to: onBody("crate"), along: { x: 0, y: 0, z: 1 },
      },
      within: { least: 0, most: 0 },
    },
  }]));
  const { pieces } = acceptStaged(layBase(timed));
  const goal = timed.staging.statements.findIndex(({ statement }) => statement.id === "lag");
  assert.ok(goal >= 0);
  const requests: Parameters<typeof timed.passes.solvePose>[] = [];
  const stationary = {
    bodies: timed.staging.bodies.map((_, body) => ({
      body, root: TRIAL_ORIGIN, values: new Float64Array(0), rates: null, velocity: null,
    })),
  };
  const secondHand = [3, 2, 3].map((second) => {
    const reference = acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second: second - 1, side: "right",
    })).bodies[0]!.root.position.z;
    const knot = acceptStaged(solveSecond({
      ...timed, passes: {
        ...timed.passes, solvePose: (...args) => {
          requests.push(args);
          return timed.passes.solvePose(...args);
        },
      },
    }, {
      unit: "delay/" + second, second, pieces, solved: [], near: stationary,
      needed: [goal], open: [{ body: 1, root: true, coordinates: new Int32Array(0) }], stated: () => true,
    }));
    return {
      reference, at: knot.pose.bodies.find(({ body }) => body === 1)!.root.position.z,
      outcomes: knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)),
    };
  });
  assert.deepEqual(requests.map(([unit, { second, tracks }]) => [unit, second, tracks?.length]), [
    ["delay/3/crate", 3, 1], ["delay/2/crate", 2, 1], ["delay/3/crate", 3, 1],
  ]);
  assert.deepEqual(requests[0], requests[2]);
  assert.deepEqual(secondHand[0], secondHand[2]);
  // timeStaging fixes the clock but has no laid ways. The moving-way
  // counterpart below checks the increasing reference with the same delay.
  assert.deepEqual(secondHand.map(({ reference }) => reference), [0, 0, 0]);
  for (const { reference, at, outcomes } of secondHand) {
    assert.deepEqual(outcomes, ["met"]);
    near(at, reference, TRIAL_SETTING.tolerance.distance, "the track sets the distance at its own second");
  }
});

test("placing a carried root depends on the holder alone across independent solves", (): void => {
  const results = [];
  for (const moves of [false, true]) for (const count of [0, 2, 4]) {
    const names = Array.from({ length: count }, (_, i) => "other" + i);
    const carrier = count === 4 ? "crane" : "arm";
    const length = count === 4 ? 2 : 1;
    const opening = placeBody(carrier, createReachRig(carrier, ["y"], length, 0), {}, true);
    const load = placeBody("load", createBlockRig({
      id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
    }));
    const others = names.map((id) => placeBody(id, createReachRig(id, ["x", "y"], 0.5, 0), {}, true));
    const bodies = count === 4 ? [...others, load, opening] : [opening, load, ...others];
    const carried = bodies.indexOf(load);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "carrying", end: atMoment("end"), bodies,
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        { type: "relation", id: "fixed", during: spanOf(atMoment("begin")),
          meet: "frames", a: onBody(carrier, "tip"), b: onBody("load"), lead: 1 },
        ...(moves ? [carrier, ...names] : names).map((body) => goalOnValue({
          id: "turn" + body, at: atMoment("end"), body, of: "h0", axis: "turn", value: 90, spread: 0,
        })),
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    const { passes, staging } = timed;
    const work = { before: 0, ordering: 0, placements: 0, sweeps: 0, solves: 0 };
    let stage: "before" | "ordering" | "placed" = "before";
    const statements = staging.statements.map((entry) => {
      const { statement } = entry;
      if (statement.type !== "relation" || statement.lead !== 1) return entry;
      const lead = statement.lead;
      return { ...entry, statement: { ...statement, get lead() {
        if (stage !== "placed") ++work[stage];
        return lead;
      } } };
    });
    const knot = acceptStaged(solveSecond({
      ...timed, staging: { ...staging, statements },
      passes: {
        ...passes,
        orderSolve: (props) => {
          stage = "ordering";
          const result = passes.orderSolve(props);
          stage = "placed";
          return result;
        },
        sweepTree: (props) => {
          if (props.pose.body === carried) ++work.sweeps;
          return passes.sweepTree(props);
        },
        placeFrames: (props) => {
          if (props.frames.some((frame) => frame.type === "fixed" && frame.body === carried))
            ++work.placements;
          return passes.placeFrames(props);
        },
        solvePose: (...args) => {
          ++work.solves;
          return passes.solvePose(...args);
        },
      },
    }, {
      unit: "turn", second: 1, pieces, solved: [], stated: () => true,
      open: bodies.flatMap((body, index) => body === load ? [] : [
        { body: index, root: false, coordinates: Int32Array.of(0) },
      ]),
    }));
    const { x, y, z } = knot.pose.bodies.find(({ body }) => body === carried)!.root.position;
    near(x, moves ? length : 0, TRIAL_SETTING.tolerance.distance, "carried x");
    near(y, 0, TRIAL_SETTING.tolerance.distance, "carried y");
    near(z, moves ? 0 : length, TRIAL_SETTING.tolerance.distance, "carried z");
    assert.deepEqual(knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)),
      Array.from({ length: count + Number(moves) }, () => "met"));
    results.push({ count, moves, work });
  }
  // One declared lead needs one read of its value and at most one presence check.
  // An independent solve cannot change the frames that place the load.
  assert.ok(results.every(({ count, moves, work }) =>
    work.before + work.ordering <= 2 && work.solves === count + Number(moves) &&
    work.placements <= 1 + Number(moves) && work.sweeps <= 1 + Number(moves)), JSON.stringify(results));
});

test("solving independent hinges cannot move an offset grip a second time", (): void => {
  const frame = {
    position: { x: 0.07, y: 0.023, z: -0.091 },
    rotation: { x: 0.6, y: 0, z: 0, w: 0.8 },
  };
  const results = [];
  for (const reverse of [false, true]) for (const count of [0, 2, 4]) {
    const arm = reverse ? "lever" : "crane";
    const other = reverse ? "fixed" : "stand";
    const length = reverse ? 1.75 : 0.75;
    const links = [arm, other, ...Array.from({ length: count }, (_, i) => "free" + i)];
    const loads = ["first", "second"];
    const bodies = [
      ...links.map((id) => placeBody(id, createReachRig(id, ["y"], length, 0), {}, true)),
      ...loads.map((id) => placeBody(id, createBlockRig({
        id, half: { x: 0.07, y: 0.05, z: 0.1 }, mass: 0.5, sites: [{ id: "grip", frame }],
      }))),
    ];
    if (reverse) bodies.reverse();
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "tools", end: atMoment("end"), bodies,
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        ...loads.map((id, i) => ({
          type: "relation" as const, id: "hang" + i, during: spanOf(atMoment("begin")),
          meet: "frames" as const, a: onBody(links[i]!, "tip"), b: onBody(id, "grip"), lead: 1 as const,
        })),
        ...links.filter((id) => id !== other).map((body) => goalOnValue({
          id: "move" + body, at: atMoment("end"), body, of: "h0", axis: "turn", value: 90, spread: 0,
        })),
      ],
    });
    const { passes, staging } = timed;
    const { pieces } = acceptStaged(layBase(timed));
    const primary = staging.statements.findIndex(({ statement }) => statement.id === "move" + arm);
    assert.ok(primary >= 0);
    const run = (selected: boolean) => {
      const visits = loads.map(() => 0);
      const knot = acceptStaged(solveSecond({
        ...timed, passes: {
          ...passes,
          sweepTree: (props) => {
            const index = loads.indexOf(bodies[props.pose.body]!.id);
            if (index >= 0) visits[index] = visits[index]! + 1;
            return passes.sweepTree(props);
          },
        },
      }, {
        unit: "rotate", second: 1, pieces, solved: [], stated: () => true,
        ...(selected ? { needed: [primary] } : {}),
        open: bodies.flatMap(({ id }, body) => links.includes(id)
          ? [{ body, root: false, coordinates: Int32Array.of(0) }] : []),
      }));
      const order = knot.asked.map(({ statements, after }) => ({
        goals: Array.from(statements, (index) => staging.statements[index]!.statement.id), after: Array.from(after),
      }));
      const outcomes = knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type));
      const placed = loads.map((id, i) => {
        const { root, velocity } = knot.pose.bodies.find(({ body }) => bodies[body]!.id === id)!;
        const held = AutoMovieGeometryRigidTransform.prepareCompose(root)(frame);
        const { x, y, z } = held.position;
        const error = Math.max(Math.abs(x - (i === 0 ? length : 0)), Math.abs(y), Math.abs(z - (i === 0 ? 0 : length)));
        return { root, velocity, error };
      });
      return { visits, order, outcomes, placed };
    };
    const all = run(false);
    const one = run(true);
    results.push({
      reverse, count, all, one,
      identical: all.placed.map((value, i) => isDeepStrictEqual(value, one.placed[i])),
    });
  }
  assert.ok(results.every(({ count, all, one, identical }) =>
    identical.every(Boolean) && all.outcomes.length === count + 1 && one.outcomes.length === 1 &&
    [all, one].every(({ outcomes, visits, order, placed }) =>
      outcomes.every((outcome) => outcome === "met") && order.every(({ after }) => after.length === 0) &&
      visits[0]! <= 2 && visits[1]! <= 1 && placed.every(({ error }) => error <= TRIAL_SETTING.tolerance.distance))),
  JSON.stringify(results));
});
