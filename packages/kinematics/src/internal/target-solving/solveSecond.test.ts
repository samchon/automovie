import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieRig,
  IAutoMovieStagingAimMeasure,
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeeting,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { layBase } from "../root-carrying/layBase";
import { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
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
import { solidsAt } from "./solidsAt";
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

/** Ask how far the tip of an arm hangs below its hinge, which only a search over poses can answer. */
const hang = (
  id: string,
  when: IAutoMovieStagingGoal["when"],
  within: IAutoMovieStagingAimMeasure["within"],
): IAutoMovieStagingGoal => ({
  type: "goal", id, when,
  aim: {
    type: "measure", within,
    measure: { type: "distance", from: TRIAL_WORLD, to: onBody("arm", "tip"), along: { x: 0, y: -1, z: 0 } },
  },
});

test("a held measure repeats one pose question until its input or bound changes", (): void => {
  const rising = { keys: [{ at: atMoment("middle"), value: 0.34 }, { at: atMoment("end"), value: 0.64 }] };
  for (const least of [0.34, rising]) {
    withTimed({
      ...TRIAL_SETTING, id: "hold", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        hang("low", { type: "interval", from: atMoment("middle"), to: null }, { least }),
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
        hang(id + "Goal", { type: "moment", at: atMoment(id) }, { least: 0.34, most: 0.34 }),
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

test("placing a carried root depends on the holder alone across independent solves", (): void => {
  const results = [];
  for (const rated of [true, false]) for (const moves of [false, true]) for (const count of [0, 2, 4]) {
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
      ...(rated ? {} : { near: { bodies: staging.bodies.map(({ rig }, body) => ({
        body, root: TRIAL_ORIGIN, values: new Float64Array(rig.coordinates.length), rates: null, velocity: null,
      })) } }),
    }));
    const { x, y, z } = knot.pose.bodies.find(({ body }) => body === carried)!.root.position;
    near(x, moves ? length : 0, TRIAL_SETTING.tolerance.distance, "carried x");
    near(y, 0, TRIAL_SETTING.tolerance.distance, "carried y");
    near(z, moves ? 0 : length, TRIAL_SETTING.tolerance.distance, "carried z");
    assert.deepEqual(knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)),
      Array.from({ length: count + Number(moves) }, () => "met"));
    // Without its rate a joint takes its own value without a question. So no load has to stand before it moves.
    const [solves, places]: readonly [number, number] = rated ? [count + Number(moves), 1 + Number(moves)] : [0, 1];
    results.push({ count, moves, rated, solves, places, work });
  }
  // One declared lead needs one read of its value and at most one presence check.
  // An independent solve cannot change the frames that place the load.
  assert.ok(results.every(({ solves, places, work }) =>
    work.before + work.ordering <= 2 && work.solves === solves &&
    work.placements <= places && work.sweeps <= places), JSON.stringify(results));
});

test("a load stays where it is while a search moves another branch than the one that bears it", (): void => {
  const placed = ["l4", "l2"].map((bearer) => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "branches", end: atMoment("end"),
      bodies: [
        placeBody("tree", drawRig([-1, 0, 1, 0, 3]), {}, true),
        placeBody("load", createBlockRig({ id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] })),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        { type: "relation", id: "held", during: spanOf(atMoment("begin")),
          meet: "frames", a: onBody("tree", bearer), b: onBody("load"), lead: 1 },
        { type: "goal", id: "lean", when: { type: "moment", at: atMoment("end") }, aim: {
          type: "measure", within: { least: 0.5, most: 0.5 },
          measure: { type: "distance", from: TRIAL_WORLD, to: onBody("tree", "l4"), along: { x: 0, y: 0, z: 1 } },
        } },
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    let sweeps: number = 0;
    const knot = acceptStaged(solveSecond({
      ...timed, passes: {
        ...timed.passes,
        sweepTree: (props) => {
          if (props.pose.body === 1) ++sweeps;
          return timed.passes.sweepTree(props);
        },
      },
    }, {
      unit: "lean", second: 1, pieces, solved: [], stated: () => true,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(2, 3) }],
    }));
    assert.deepEqual(knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type)), ["met"]);
    near(knot.pose.bodies[1]!.root.position.z, bearer === "l4" ? 0.5 : 0, TRIAL_SETTING.tolerance.distance, bearer);
    return sweeps;
  });
  assert.ok(placed[1]! < placed[0]!, `${placed[1]} sweeps beside the search and ${placed[0]} on its branch`);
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


test.each([4, 8])("a sparse lift reads its clearance opponent but none of %i unrelated bodies", (count) => {
  const root = (x: number) => ({ ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } });
  const block = (id: string, x: number, fixed: boolean) => placeBody(id, createBlockRig({
    id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: fixed ? null : 1, sites: [],
  }), { place: root(x) }, fixed);
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "partial", end: atMoment("end"), clearance: null,
    bodies: [
      block("moving", 0, false),
      ...Array.from({ length: count }, (_, i) => block("far" + i, i + 2, true)),
      block("stop", 0.1, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "meeting", id: "apart", during: spanOf(atMoment("begin"), atMoment("end")),
        a: { bodies: ["moving"] }, b: { bodies: ["stop"] },
        law: { type: "clear", margin: 0.02, yields: "a" },
      },
      goalOnPlace("place", atMoment("end"), onBody("moving"), root(-0.04).position),
    ],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const bodyAt = (body: number, x: number) => ({
    body, root: root(x), values: new Float64Array(), velocity: null, rates: null,
  });
  const mover = bodyAt(0, -0.01);
  const run = (sparse: boolean) => {
    let pairs = 0;
    const knot = acceptStaged(solveSecond({
      ...timed, passes: {
        ...timed.passes, solvePose: (unit, props) => {
          pairs += props.solids?.pairs.length ?? 0;
          assert.equal(props.near.bodies.find(({ body }) => body === 0)?.root.position.x, -0.01);
          return timed.passes.solvePose(unit, props);
        },
      },
    }, {
      unit: "partial", second: 1, pieces, solved: [], stated: () => false,
      open: [{ body: 0, root: true, coordinates: new Int32Array() }],
      near: { bodies: sparse ? [mover] : [mover, bodyAt(count + 1, 0.1)] },
    }));
    assert.ok(pairs > 0);
    assert.deepEqual(knot.pose.bodies.map(({ body }) => body), [0, count + 1]);
    assert.equal(knot.pose.bodies[1]!.root.position.x, 0.1);
    return knot.pose.bodies[0];
  };
  assert.deepEqual(run(true), run(false));
});

test("clearance approaches read a solved prefix once and keep the first pose at a shared second", () => {
  for (const count of [8, 16]) {
    const half = { x: 0.05, y: 0.05, z: 0.05 };
    const arm = createReachRig("finger", ["y"], 1, 0);
    const pad: IAutoMovieRig = {
      ...arm, links: [arm.links[0]!, {
        ...arm.links[1]!, solids: [{
          kind: "sphere", material: "steel", id: "tip", radius: 0.05,
          transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } },
        }],
      }],
    };
    const times = Array.from({ length: count }, (_, i) => i);
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "close", end: atMoment("end"),
      bodies: [
        placeBody("finger", pad, {}, true),
        placeBody("stop", createBlockRig({ id: "stop", half, mass: null, sites: [] }),
          { place: { ...TRIAL_ORIGIN, position: { x: 0.1, y: 0, z: 1 } } }, true),
      ],
      statements: [
        ...times.map((i) => momentAt("open" + i, i)), momentAt("end", count),
        ...times.map((i): IAutoMovieStagingGoal => ({
          type: "goal", id: "touch" + i, when: { type: "moment", at: atMoment("end") },
          approach: { from: atMoment("open" + i) }, by: [{ body: "finger", of: "h0" }], roots: [],
          aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["finger"] }, b: { bodies: ["stop"] } }, within: { most: 0 } },
        })),
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    let visits = 0;
    const solved = times.slice().reverse().flatMap((second) => [second, -100].map((angle) => ({
      get second() { ++visits; return second; },
      asked: [], parts: [], pose: { bodies: [
        { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(angle), velocity: null, rates: null },
        { body: 1, root: { ...TRIAL_ORIGIN, position: { x: 0.1, y: 0, z: 1 } }, values: new Float64Array(), velocity: null, rates: null },
      ] },
    })));
    const openings: number[] = [];
    const knot = acceptStaged(solveSecond({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (unit, request) => {
          for (const { pose } of request.kept) openings.push(pose.bodies[0]!.values[0]!);
          return timed.passes.solvePose(unit, request);
        },
      },
    }, {
      unit: "close", second: count, pieces, solved, stated: () => false,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    }));
    assert.deepEqual(openings, times);
    assert.ok(visits > 0 && visits <= 2 * count, JSON.stringify({ count, visits }));
    const results = knot.parts.flatMap(({ answers }) => answers.map(({ outcome }) => outcome.type));
    assert.deepEqual(results, times.map(() => "met"));
  }
});


test.each([4, 8])("a carried payload probes only the paired links of %i obstacles before ordering", (count) => {
  const block = (id: string, mass: number | null) => createBlockRig({
    id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass, sites: [],
  });
  const carrier = block("carrier", 1);
  const root = (x: number) => ({ ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "probes", clearance: { margin: 0.01 }, end: atMoment("end"),
    bodies: [
      placeBody("carrier", { ...carrier, links: [{ ...carrier.links[0]!, solids: [] }] }),
      placeBody("load", block("load", 1)),
      ...Array.from({ length: count }, (_, i) => {
        const id = "post" + i;
        return placeBody(id, block(id, null), { place: root(2 + i) }, true);
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "relation", id: "holds", during: spanOf(atMoment("begin")), meet: "frames", a: onBody("carrier"), b: onBody("load"), lead: 1 },
      goalOnPlace("target", atMoment("end"), onBody("carrier"), TRIAL_ORIGIN.position),
    ],
  });
  const held = timed.staging.statements.findIndex(({ statement }) => statement.id === "holds");
  const { pieces } = acceptStaged(layBase(timed));
  const pose = (x: number) => ({ bodies: timed.staging.bodies.map((_, body) => ({
    body, root: root(body < 2 ? x : body), values: new Float64Array(), velocity: null, rates: null,
  })) });
  // The path alone keeps every post far away. The alternative pose
  // can bring the payload up to a post without changing the gap law.
  const read = solidsAt(timed, pieces, []);
  const moving = [{ body: 1, root: true, coordinates: new Int32Array() }];
  assert.equal(read(1, "left", moving), null);
  const alternate = read(1, "left", moving, new Set([1]));
  assert.ok(alternate);
  assert.equal(alternate.solids.pairs.length, count);
  for (const { pair, statement } of alternate.solids.pairs) {
    assert.equal(statement, null);
    assert.equal(pair.gap, 0.01);
  }
  assert.equal(read(1, "left", moving), null);
  for (const [start, guess] of [[0, 0], [0, 1.9], [1.9, 0]] as const) {
    const sweeps: number[] = [];
    const ordered: number[][] = [];
    const selections: number[][] = [];
    const plan = prepareSolvePlan(timed.passes.orderSolve);
    let preparations = 0;
    const result = acceptStaged(solveSecond({
      ...timed, passes: {
        ...timed.passes,
        sweepTree: (props) => {
          if (ordered.length === 0 && props.pose.body > 0) {
            sweeps.push(props.pose.body);
            assert.deepEqual(props.want.links, Int32Array.of(0));
          }
          return timed.passes.sweepTree(props);
        },
      },
    }, {
      unit: "probe", second: 1, pieces, solved: [], stated: () => false,
      plan: {
        ...plan,
        order: (props) => {
          ordered.push(Array.from(props.rows ?? []));
          return plan.order(props);
        },
        carriedReader: (solids) => {
          ++preparations;
          assert.equal(solids.pairs.length, count);
          const reader = plan.carriedReader(solids);
          return {
            width: reader.width,
            read: (places, cutoff, selection) => {
              assert.equal(cutoff, solids.slack + 2 * timed.staging.staging.tolerance.distance);
              assert.ok(selection);
              selections.push([...selection]);
              return reader.read(places, cutoff, selection);
            },
          };
        },
      },
      open: [{ body: 0, root: true, coordinates: new Int32Array() }],
      near: pose(start), guess: pose(guess),
    }));
    assert.deepEqual(ordered, [start === 0 && guess === 0 ? [] : [held]]);
    const probes = start === 0 ? 2 : 1;
    assert.equal(preparations, 1);
    assert.deepEqual(selections, Array.from({ length: probes }, () => Array.from({ length: count }, (_, i) => i)));
    assert.equal(sweeps.length, probes * (count + 1));
    for (let body = 1; body <= count + 1; ++body) assert.equal(sweeps.filter((item) => item === body).length, probes);
    const load = result.pose.bodies.find(({ body }) => body === 1)!;
    near(load.root.position.x, 0, TRIAL_SETTING.tolerance.distance, "the carrier brought its load");
  }
});

test.each([false, true])("only the second payload still needs a mesh distance at the guess, close %s", (close) => {
  const block = createBlockRig({ id: "body", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
  const link = block.links[0]!;
  const carrier = { ...block, links: [{ ...link, solids: [] }] };
  const payload: IAutoMovieRig = { ...block, id: "payload", links: [{ ...link, solids: [{
    kind: "sphere", id: "ball", material: "surface", transform: TRIAL_ORIGIN, radius: 0.05,
  }] }] };
  const plate: IAutoMovieRig = { ...block, id: "plate", links: [{ ...link, mass: null, solids: [{
    kind: "mesh", id: "face", material: "surface", transform: TRIAL_ORIGIN, closed: false,
    positions: Float64Array.of(0, -1, -1, 0, 1, -1, 0, 0, 1), indices: Uint32Array.of(0, 1, 2),
  }] }] };
  const root = (x: number) => ({ ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "twoLoads", end: atMoment("end"), clearance: { margin: 0.01 },
    bodies: [
      placeBody("one", carrier), placeBody("first", payload),
      placeBody("two", carrier, { place: root(4) }), placeBody("second", payload, { place: root(4) }),
      placeBody("wall", plate, { place: root(2) }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "relation", id: "left", during: spanOf(atMoment("begin")), meet: "frames", a: onBody("one"), b: onBody("first"), lead: 1 },
      { type: "relation", id: "right", during: spanOf(atMoment("begin")), meet: "frames", a: onBody("two"), b: onBody("second"), lead: 1 },
      goalOnPlace("targetA", atMoment("end"), onBody("one"), root(0).position),
      goalOnPlace("targetB", atMoment("end"), onBody("two"), root(4).position),
    ],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const { first, bodies: original } = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: timed.staging.bodies.map(({ rig }) => rig),
  }));
  const pairs = [1, 3].map((body) => ({
    pair: { type: "apart" as const, a: first[body]!, b: first[4]!, gap: 0.01 },
    statement: null, rank: 0 as const,
  }));
  let gathers = 0;
  const bodies = { ...original, get trees() { ++gathers; return original.trees; } };
  const pose = (left: number, right: number) => ({ bodies: [left, left, right, right, 2].map((x, body) => ({
    body, root: root(x), values: new Float64Array(), velocity: null, rates: null,
  })) });
  const ordered: number[][] = [];
  const selections: number[][] = [];
  const plan = prepareSolvePlan((props) => {
    ordered.push(Array.from(props.rows ?? []));
    return timed.passes.orderSolve(props);
  });
  acceptStaged(solveSecond(timed, {
    unit: "both", second: 1, pieces, solved: [], stated: () => false,
    open: [0, 2].map((body) => ({ body, root: true, coordinates: new Int32Array() })),
    near: pose(1.945, 4), guess: pose(0, close ? 2.055 : 4),
    solids: () => ({ first, solids: { bodies, first, pairs, slack: 0 } }),
    plan: {
      ...plan,
      carriedReader: (solids) => {
        const reader = plan.carriedReader(solids);
        assert.ok(gathers > 0);
        gathers = 0;
        return {
          width: reader.width,
          read: (places, cutoff, selection) => {
            assert.ok(selection);
            selections.push([...selection]);
            const result = reader.read(places, cutoff, selection);
            assert.ok(result.success);
            assert.equal(gathers, 0);
            return result;
          },
        };
      },
    },
  }));
  assert.deepEqual(selections, [[0, 1], [1]]);
  const number = (id: string) => timed.staging.statements.findIndex(({ statement }) => statement.id === id);
  assert.deepEqual(ordered, [close ? [number("left"), number("right")] : [number("left")]]);
});

/** Solve the second at which a slide closes on a block. The place of its joint is the room between both faces. */
const closeSlide = (
  meetings: readonly {
    readonly from: string;
    readonly to: string;
    readonly law: IAutoMovieStagingMeeting["law"];
  }[],
  goal: IAutoMovieStagingGoal,
  { rated, leaves = false }: {
    readonly rated?: AutoMovieCompilerSide | "both";
    /** Whether the block is loose, held by the bed of the slide until that has closed and free behind it. */
    readonly leaves?: boolean;
  } = {},
): { readonly room: number; readonly gaps: readonly number[] } => {
  const pad = createBlockRig({ id: "pad", half: { x: 0.01, y: 0.03, z: 0.03 }, mass: null, sites: [] });
  const link = pad.links[0]!;
  const slide: IAutoMovieRig = {
    ...pad, id: "slide",
    links: [{ id: "bed", mass: null, solids: [] }, link],
    joints: [{
      id: "jaw", parent: "bed", child: link.id,
      frame: { ...TRIAL_ORIGIN, position: { x: 0.01, y: 0, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 },
        range: { least: -0.05, most: 0.1 }, rest: 0.08,
      }] },
    }],
  };
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "closing", clearance: null, end: atMoment("end"),
    bodies: [
      placeBody("slide", slide, {}, true),
      placeBody("block", createBlockRig({
        id: "block", half: { x: 0.02, y: 0.03, z: 0.03 }, mass: leaves ? 1 : null,
        sites: [{ id: "face", frame: { ...TRIAL_ORIGIN, position: { x: 0.02, y: 0, z: 0 } } }],
      }), { place: { ...TRIAL_ORIGIN, position: { x: -0.02, y: 0, z: 0 } } }, !leaves),
    ],
    statements: [
      momentAt("begin", 0), momentAt("closed", 1), momentAt("end", 2),
      ...(leaves ? [{
        type: "relation" as const, id: "held", during: spanOf(atMoment("begin"), atMoment("closed")),
        meet: "frames" as const, a: onBody("slide"), b: onBody("block", "face"),
        hold: { turnX: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const } },
      }] : []),
      ...meetings.map(({ from, to, law }, i): IAutoMovieStagingMeeting => ({
        type: "meeting", id: `meets${i}`, during: spanOf(atMoment(from), atMoment(to)),
        a: { bodies: ["slide"] }, b: { bodies: ["block"] }, law,
      })),
      goal,
    ],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const closed = timed.schedule.seconds.indexOf(1);
  let gaps: readonly number[] = [];
  const knot = acceptStaged(solveSecond({
    ...timed,
    // A later step finds the free movement of the block.
    ...(leaves ? { steps: [
      { stretches: [{ body: 0, from: 0, to: 1 }, { body: 1, from: 0, to: closed }], runs: [], after: new Int32Array() },
      { stretches: [{ body: 1, from: closed, to: 1 }], runs: [], after: Int32Array.of(0) },
    ] } : {}),
    passes: {
      ...timed.passes,
      solvePose: (unit, request) => {
        gaps = (request.solids?.pairs ?? []).map(({ pair }) => pair.gap + 0);
        return timed.passes.solvePose(unit, request);
      },
    },
  }, {
    unit: "closing", second: 1, pieces, solved: [], stated: () => true,
    ...(rated === undefined ? {} : { rated }),
    open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    near: { bodies: [
      { body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0.001), rates: Float64Array.of(0),
        velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position } },
      { body: 1, root: { ...TRIAL_ORIGIN, position: { x: -0.02, y: 0, z: 0 } }, values: new Float64Array(),
        rates: null, velocity: null },
    ] },
  }));
  return { room: knot.pose.bodies[0]!.values[0]!, gaps };
};

const closes = (when: IAutoMovieStagingGoal["when"]): IAutoMovieStagingGoal => ({
  type: "goal", id: "closes", when, by: [{ body: "slide", of: "jaw" }], roots: [],
  aim: {
    type: "measure", within: { most: 0 },
    measure: { type: "clearance", a: { bodies: ["slide"] }, b: { bodies: ["block"] } },
  },
});

const SOLID = { type: "solid", depth: 0 } as const;

test.each([
  ["at a moment", { type: "moment", at: atMoment("closed") }],
  ["in a hold without length", spanOf(atMoment("closed"), atMoment("closed"))],
] as const)("a slide that closes %s where its solid meeting ends stands as if the meeting went on", (_, when) => {
  const goes = closeSlide([{ from: "begin", to: "end", law: SOLID }], closes(when));
  const ends = closeSlide([{ from: "begin", to: "closed", law: SOLID }], closes(when));
  assert.ok(goes.room > 0 && goes.room <= TRIAL_SETTING.tolerance.distance, String(goes.room));
  assert.equal(ends.room, goes.room);
  assert.deepEqual(ends.gaps, goes.gaps);
  // Without the meeting only the pair of the goal is there.
  assert.equal(closeSlide([], closes(when)).gaps.length, goes.gaps.length - 1);
  // A block that comes free at that second is still held before it.
  const left = closeSlide([{ from: "begin", to: "closed", law: SOLID }], closes(when), { leaves: true });
  assert.equal(left.room, goes.room);
});

test("where one gap ends and another begins the pose keeps the wider one, and each side its own rates", () => {
  const wide = { type: "clear", margin: 0.004 } as const;
  // The wish lasts on both sides, so each of them asks for a rate.
  const stays: IAutoMovieStagingGoal = {
    ...goalOnValue({ id: "stays", at: atMoment("closed"), body: "slide", of: "jaw", axis: "along", value: 0, spread: 0.01 }),
    when: spanOf(atMoment("begin")),
  };
  for (const [first, then] of [[wide, SOLID], [SOLID, wide]] as const) {
    const meetings = [{ from: "begin", to: "closed", law: first }, { from: "closed", to: "end", law: then }];
    const { room, gaps } = closeSlide(meetings, stays);
    assert.deepEqual(gaps, [0.004]);
    assert.ok(room >= 0.004 - 1e-9 && room <= 0.01, String(room));
    const gapOf = ({ type }: typeof first): number => type === "clear" ? wide.margin : SOLID.depth;
    assert.deepEqual(closeSlide(meetings, stays, { rated: "left" }).gaps, [gapOf(first)]);
    assert.deepEqual(closeSlide(meetings, stays, { rated: "right" }).gaps, [gapOf(then)]);
    assert.deepEqual(closeSlide(meetings, stays, { rated: "both" }).gaps, [0.004]);
  }
});

test.each([5, 32, 39])("the first pose clears its own hanging link turned in by %i degrees", (angle) => {
  const rig: IAutoMovieRig = {
    type: "rig", id: "hinge", materials: [{ id: "steel" }],
    links: [
      { id: "post", mass: null, solids: [{
        kind: "capsule", id: "stand", material: "steel", radius: 0.15, halfLength: 0.3,
        transform: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.2, z: 0 } },
      }] },
      { id: "arm", mass: null, solids: [{
        kind: "capsule", id: "sleeve", material: "steel", radius: 0.04, halfLength: 0.15,
        transform: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.15, z: 0 } },
      }] },
    ],
    joints: [{
      id: "pivot", parent: "post", child: "arm",
      frame: { ...TRIAL_ORIGIN, position: { x: 0.23, y: 0, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 },
        range: { least: -80, most: 120 }, rest: -angle,
      }] },
    }],
  };
  // At 39 degrees the lower cap starts 169 mm inside its clearance.
  const room = (degrees: number) => 0.23 + 0.3 * AutoMovieGeometryMath.sin(degrees * Math.PI / 180) - 0.15 - 0.04 - 0.02;
  assert.ok(room(-angle) < -0.005);
  for (const apart of [false, true]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "hung", end: atMoment("end"),
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      bodies: [placeBody("stand", {
        ...rig, relations: apart ? [{ type: "apart", id: "free", a: ["post"], b: ["arm"], gap: 0.02, tolerance: 0.001 }] : [],
      }, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        goalOnValue({ id: "room", at: atMoment("begin"), body: "stand", of: "pivot", axis: "turn", value: 0, spread: 80 }),
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    const pose = { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(-angle), velocity: null, rates: null }] };
    const pairs: number[] = [];
    const answer = acceptStaged(solveSecond({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (unit, request) => {
          pairs.push(request.solids?.pairs.length ?? 0);
          return timed.passes.solvePose(unit, request);
        },
      },
    }, {
      unit: "hung", second: 0, pieces, solved: [], stated: () => false,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], near: pose, guess: pose,
    }));
    const value = answer.pose.bodies[0]!.values[0]!;
    if (!apart) {
      assert.equal(value, -angle);
      assert.ok(pairs.every((count) => count === 0));
      continue;
    }
    assert.ok(pairs.length > 0 && pairs.every((count) => count === 1), JSON.stringify(pairs));
    assert.ok(room(value) >= -0.001 && room(value) <= 0.005, JSON.stringify({ angle, value, room: room(value) }));
  }
});

test("solveSecond indexes active locks linearly across repeated coordinates and isolates lock flips and couplings", (): void => {
  const runLocked = (count: number, flipBody0: boolean, target0: number) => {
    const rig = drawRig([-1, 0]);
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: `locked-${count}`,
      end: atMoment("end"),
      bodies: Array.from({ length: count }, (_, i) =>
        placeBody(`b${i}`, { ...rig, id: `b${i}` }, { place: TRIAL_ORIGIN }, true)),
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        goalOnValue({ id: "g0", at: atMoment("end"), body: "b0", of: "j1", axis: "turn", value: target0, spread: 0 }),
        goalOnValue({ id: "g1", at: atMoment("end"), body: "b1", of: "j1", axis: "turn", value: 15, spread: 0 }),
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    let lockReads = 0;
    const locks = Array.from({ length: count }, (_, i) => {
      const interval = i === 0 && !flipBody0 ? { start: 2, end: 3 } : { start: 0, end: 2 };
      return {
        statement: 0,
        get body() { ++lockReads; return i; },
        get coordinate() { ++lockReads; return 0; },
        interval,
        value: 0,
        rate: 0,
      };
    });
    const open = Array.from({ length: count }, (_, body) => ({
      body,
      root: false,
      coordinates: Int32Array.of(0),
    }));
    const knot = acceptStaged(solveSecond(timed, {
      unit: `locked-${count}`,
      second: 1,
      pieces,
      solved: [],
      stated: () => true,
      open,
      locks,
    }));
    return {
      lockReads,
      b0: knot.pose.bodies.find(({ body }) => body === 0)!.values[0]!,
      b1: knot.pose.bodies.find(({ body }) => body === 1)!.values[0]!,
    };
  };

  // Scaling bodies and locks 8 -> 16 keeps lock reads linear O(L), not quadratic O(O * L).
  const r8 = runLocked(8, true, 20);
  const r16 = runLocked(16, true, 20);
  assert.ok(r16.lockReads <= 2.2 * r8.lockReads, `lock reads must scale linearly: 8->${r8.lockReads}, 16->${r16.lockReads}`);
  // Both body 0 and body 1 are locked at 0.
  assert.equal(r8.b0, 0);
  assert.equal(r8.b1, 0);

  // Flipping body 0's lock at the same second frees body 0 to reach target0 while body 1 stays locked.
  const flipped = runLocked(8, false, 20);
  assert.ok(Math.abs(flipped.b0 - 20) < 0.5, `unlocked body 0 should reach 20, got ${flipped.b0}`);
  assert.equal(flipped.b1, 0);

  // Positive control: changing body 0's RHS target updates only body 0.
  const shifted = runLocked(8, false, 30);
  assert.ok(Math.abs(shifted.b0 - 30) < 0.5, `shifted body 0 should reach 30, got ${shifted.b0}`);
  assert.equal(shifted.b1, 0);

  // Coupling control: a sum coupling joins only its two coordinates, leaving a third independent hinge out.
  const threeHinge = drawRig([-1, 0, 0, 0]);
  const solveCoupled = (coupled: boolean) => {
    const rig = coupled
      ? {
          ...threeHinge,
          couplings: [{
            type: "sum" as const,
            id: "pair",
            terms: [
              { coordinate: { of: "j1", axis: "turn" }, factor: 1 },
              { coordinate: { of: "j2", axis: "turn" }, factor: -1 },
            ],
            range: { least: 0, most: 0 },
          }],
        }
      : threeHinge;
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: `coupled-${coupled}`,
      end: atMoment("end"),
      bodies: [placeBody("arm", rig, { place: TRIAL_ORIGIN }, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        goalOnValue({ id: "g1", at: atMoment("end"), body: "arm", of: "j1", axis: "turn", value: 15, spread: 0 }),
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    const knot = acceptStaged(solveSecond(timed, {
      unit: `coupled-${coupled}`,
      second: 1,
      pieces,
      solved: [],
      stated: () => true,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2) }],
    }));
    const sizes = knot.asked.map(({ unknowns }) => unknowns.reduce((sum, u) => sum + u.coordinates.length, 0));
    return { sizes, values: [...knot.pose.bodies[0]!.values] };
  };
  const plain = solveCoupled(false);
  const coupled = solveCoupled(true);
  assert.deepEqual(plain.sizes, [1]);
  assert.deepEqual(coupled.sizes, [2]);
  assert.ok(Math.abs(plain.values[0]! - 15) < 0.5 && plain.values[1] === 0 && plain.values[2] === 0);
  assert.ok(Math.abs(coupled.values[0]! - 15) < 0.5 && Math.abs(coupled.values[1]! - 15) < 0.5 && coupled.values[2] === 0);
});

test("solveSecond closes intrinsic rig loops when no statement is active while skipping unrelated limbs and targeted solves", (): void => {
  const rig: IAutoMovieRig = {
    type: "rig",
    id: "intrinsic-loop",
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "arm", mass: null, solids: [] },
      { id: "tail", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "armJoint",
        parent: "base",
        child: "arm",
        frame: TRIAL_ORIGIN,
        motion: {
          type: "axes",
          axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }],
        },
      },
      {
        id: "tailJoint",
        parent: "base",
        child: "tail",
        frame: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } },
        motion: {
          type: "axes",
          axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }],
        },
      },
    ],
    sites: [
      { id: "anchor", surface: { type: "point" }, on: { type: "link", id: "base", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } } },
      { id: "tip", surface: { type: "point" }, on: { type: "link", id: "arm", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } } },
    ],
    couplings: [
      {
        type: "loop",
        id: "pin",
        a: "tip",
        b: "anchor",
        hold: {
          x: { type: "held", value: 0 },
          y: { type: "held", value: 0 },
          z: { type: "held", value: 0 },
          turnX: { type: "open" },
          turnY: { type: "open" },
          turnZ: { type: "open" },
        },
      },
    ],
  };
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "intrinsic-no-goal",
    end: atMoment("end"),
    bodies: [placeBody("looped", rig, { place: TRIAL_ORIGIN }, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const { pieces } = acceptStaged(layBase(timed));
  const displacedNear = {
    bodies: [{
      body: 0,
      root: TRIAL_ORIGIN,
      values: Float64Array.of(30, 12),
      velocity: null,
      rates: null,
    }],
  };
  const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];

  // With no active goals/relations/keys and no `needed` filter, solveSecond closes the loop on coord 0 only.
  const closed = acceptStaged(solveSecond(timed, {
    unit: "intrinsic-open",
    second: 0.5,
    pieces,
    open,
    near: displacedNear,
    stated: () => true,
    solved: [],
  }));
  assert.equal(closed.asked.length, 1);
  assert.equal(closed.asked[0]!.statements.length, 0);
  assert.deepEqual([...closed.asked[0]!.unknowns[0]!.coordinates], [0]);
  near(closed.pose.bodies[0]!.values[0]!, 0, 0.1, "intrinsic loop must close back to 0 deg");
  near(closed.pose.bodies[0]!.values[1]!, 12, 1e-12, "unrelated limb must remain untouched");

  // Negative control: targeted solve (`needed: []`) must not pull in intrinsic loop parts.
  const targeted = acceptStaged(solveSecond(timed, {
    unit: "intrinsic-targeted",
    second: 0.5,
    pieces,
    open,
    near: displacedNear,
    stated: () => true,
    solved: [],
    needed: [],
  }));
  assert.equal(targeted.asked.length, 0);
  near(targeted.pose.bodies[0]!.values[0]!, 30, 1e-12, "targeted solve leaves loop coord untouched");
  near(targeted.pose.bodies[0]!.values[1]!, 12, 1e-12, "targeted solve leaves tail coord untouched");

  // Two independent loops on one body must produce two separate minimal parts, and an active goal on one
  // loop must not duplicate its coordinates into an extra zero-statement part.
  const twoLoopRig: IAutoMovieRig = {
    type: "rig",
    id: "two-independent-loops",
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "armA", mass: null, solids: [] },
      { id: "armB", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "jA", parent: "base", child: "armA", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
      },
      {
        id: "jB", parent: "base", child: "armB", frame: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
      },
    ],
    sites: [
      { id: "anchorA", surface: { type: "point" }, on: { type: "link", id: "base", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } } },
      { id: "tipA", surface: { type: "point" }, on: { type: "link", id: "armA", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } } },
      { id: "anchorB", surface: { type: "point" }, on: { type: "link", id: "base", frame: { ...TRIAL_ORIGIN, position: { x: 2, y: 1, z: 0 } } } },
      { id: "tipB", surface: { type: "point" }, on: { type: "link", id: "armB", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } } },
    ],
    couplings: [
      {
        type: "loop", id: "pinA", a: "tipA", b: "anchorA",
        hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
      {
        type: "loop", id: "pinB", a: "tipB", b: "anchorB",
        hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ],
  };
  const twoTimed = timeStaging({
    ...TRIAL_SETTING,
    id: "two-independent-loops-play",
    end: atMoment("end"),
    bodies: [placeBody("both", twoLoopRig, { place: TRIAL_ORIGIN }, true)],
    statements: [
      momentAt("begin", 0),
      momentAt("end", 1),
      goalOnValue({ id: "holdA", at: atMoment("end"), body: "both", of: "jA", axis: "turn", value: 0, spread: 0 }),
    ],
  });
  const twoBase = acceptStaged(layBase(twoTimed));
  const twoNear = {
    bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(25, -20), velocity: null, rates: null }],
  };
  // At t = 0.5 (no active goal): two separate minimal parts ([0] and [1]).
  const bothIntrinsic = acceptStaged(solveSecond(twoTimed, {
    unit: "two-loops-interior",
    second: 0.5,
    pieces: twoBase.pieces,
    open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    near: twoNear,
    stated: () => true,
    solved: [],
  }));
  assert.deepEqual(
    bothIntrinsic.asked.map((p) => [...p.unknowns[0]!.coordinates]),
    [[0], [1]],
  );
  near(bothIntrinsic.pose.bodies[0]!.values[0]!, 0, 0.1, "independent loop A closes");
  near(bothIntrinsic.pose.bodies[0]!.values[1]!, 0, 0.1, "independent loop B closes");

  // At t = 1 (active goal owns loop A): only loop B is appended as an intrinsic part, no duplicate for loop A.
  const mixedLoops = acceptStaged(solveSecond(twoTimed, {
    unit: "two-loops-mixed",
    second: 1,
    pieces: twoBase.pieces,
    open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    near: twoNear,
    stated: () => true,
    solved: [],
  }));
  assert.equal(mixedLoops.asked.length, 2);
  assert.equal(mixedLoops.asked[0]!.statements.length, 1);
  assert.deepEqual([...mixedLoops.asked[0]!.unknowns[0]!.coordinates], [0]);
  assert.equal(mixedLoops.asked[1]!.statements.length, 0);
  assert.deepEqual([...mixedLoops.asked[1]!.unknowns[0]!.coordinates], [1]);
  near(mixedLoops.pose.bodies[0]!.values[0]!, 0, 0.1, "goal-owned loop A closes");
  near(mixedLoops.pose.bodies[0]!.values[1]!, 0, 0.1, "independent intrinsic loop B closes");

  // Already-closed loop must NOT be emitted or solved when correcting an unrelated limb on the same body.
  const closedLoopNear = {
    bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 12), velocity: null, rates: Float64Array.of(0, 0) }],
  };
  const untouchedClosed = acceptStaged(solveSecond(timed, {
    unit: "already-closed-loop-untouched",
    second: 0.5,
    pieces,
    open,
    near: closedLoopNear,
    stated: () => true,
    solved: [],
  }));
  assert.equal(untouchedClosed.asked.length, 0, "already-closed intrinsic loop must not trigger pose solves");
  near(untouchedClosed.pose.bodies[0]!.values[0]!, 0, 1e-12, "already-closed loop stays at 0");
  near(untouchedClosed.pose.bodies[0]!.values[1]!, 12, 1e-12, "unrelated limb stays untouched");

  // Two loops sharing a follower coordinate must be grouped into ONE single part with zero duplicate owners,
  // and a singleton open follower in a multi-coordinate loop must be permitted cleanly.
  const sharedRig: IAutoMovieRig = {
    type: "rig",
    id: "shared-follower-loops",
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "hub", mass: null, solids: [] },
      { id: "armA", mass: null, solids: [] },
      { id: "armB", mass: null, solids: [] },
    ],
    joints: [
      {
        id: "hubJoint", parent: "base", child: "hub", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
      },
      {
        id: "armAJoint", parent: "hub", child: "armA", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
      },
      {
        id: "armBJoint", parent: "hub", child: "armB", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -1, z: 0 } },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -170, most: 170 }, rest: 0 }] },
      },
    ],
    sites: [
      { id: "anchorA", surface: { type: "point" }, on: { type: "link", id: "base", frame: { ...TRIAL_ORIGIN, position: { x: 1, y: 1, z: 0 } } } },
      { id: "tipA", surface: { type: "point" }, on: { type: "link", id: "armA", frame: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } } },
      { id: "anchorB", surface: { type: "point" }, on: { type: "link", id: "base", frame: { ...TRIAL_ORIGIN, position: { x: 1, y: -1, z: 0 } } } },
      { id: "tipB", surface: { type: "point" }, on: { type: "link", id: "armB", frame: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } } },
    ],
    couplings: [
      {
        type: "loop", id: "loopA", a: "tipA", b: "anchorA",
        hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
      {
        type: "loop", id: "loopB", a: "tipB", b: "anchorB",
        hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ],
  };
  const sharedTimed = timeStaging({
    ...TRIAL_SETTING,
    id: "shared-follower-play",
    end: atMoment("end"),
    bodies: [placeBody("shared", sharedRig, { place: TRIAL_ORIGIN }, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const sharedBase = acceptStaged(layBase(sharedTimed));
  const sharedGrouped = acceptStaged(solveSecond(sharedTimed, {
    unit: "shared-follower-grouped",
    second: 0.5,
    pieces: sharedBase.pieces,
    open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2) }],
    near: { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(15, -10, 10), velocity: null, rates: null }] },
    stated: () => true,
    solved: [],
  }));
  assert.equal(sharedGrouped.asked.length, 1, "two loops sharing hubJoint must group into one part");
  assert.deepEqual([...sharedGrouped.asked[0]!.unknowns[0]!.coordinates], [0, 1, 2]);

  // Singleton open follower: hubJoint fixed at 0, armBJoint closed at 0, only armAJoint (1) open and displaced.
  const singleton = acceptStaged(solveSecond(sharedTimed, {
    unit: "singleton-open-follower",
    second: 0.5,
    pieces: sharedBase.pieces,
    open: [{ body: 0, root: false, coordinates: Int32Array.of(1) }],
    near: { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(0, 25, 0), velocity: null, rates: null }] },
    stated: () => true,
    solved: [],
  }));
  assert.equal(singleton.asked.length, 1);
  assert.deepEqual([...singleton.asked[0]!.unknowns[0]!.coordinates], [1]);
  near(singleton.pose.bodies[0]!.values[1]!, 0, 0.1, "singleton open follower closes loop A");
});
