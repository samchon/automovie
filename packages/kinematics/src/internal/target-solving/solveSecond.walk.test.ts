import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readTerm } from "../approach-laying/readTerm";
import { placeRests } from "../contact-resting/placeRests";
import { activeAt } from "../frame-moving/activeAt";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { velocityOfLink } from "../frame-moving/velocityOfLink";
import { firstWay } from "../leg-solving/firstWay";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { statementInterval } from "../schedule-setting/statementInterval";
import { acceptStaged } from "../test/acceptStaged";
import { HORSE_WALK } from "../test/trial/HORSE_WALK";
import { createHorseWalk } from "../test/trial/createHorseWalk";
import { createPersonWalk } from "../test/trial/createPersonWalk";
import { readHorseWalk } from "../test/trial/readHorseWalk";
import { readWalkFigures } from "../test/trial/readWalkFigures";
import { withTimed } from "../test/trial/withTimed";
import { solveSecond } from "./solveSecond";

/** Ask the original joint and contact graph only at the boundaries under test. */
function walk(declared: ITimed, name: string, count: number) {
  const first = acceptStaged(firstWay(declared, {
    ...acceptStaged(layBase(declared)), led: [], corrections: [], masses: [],
  }, 0));
  // A resting axis becomes a held number only after the initial way has
  // put the contact on the ground. Use the same preparation as playSteps.
  const timed = acceptStaged(placeRests(declared, first, 0));
  const movement = timed === declared ? first : acceptStaged(playMovement(timed, first));
  const { staging, schedule: { seconds }, passes } = timed;
  const body = staging.bodies.findIndex((one) => one.id === name);
  const { rig } = staging.bodies[body]!;
  const contacts = staging.statements.flatMap((one, number) =>
    one.statement.type !== "relation" ? [] : [{
      name: one.address.path.at(-1)!, number, ...statementInterval(staging, seconds, number),
    }]);
  assert.equal(contacts.length, count);
  const { pieces } = movement;
  const base = pieces.find((one) => one.body === body)!;
  const open = [{ body, root: true, coordinates: Int32Array.from(rig.coordinates.keys()) }];
  const stated = (_: number, freedom: number | "root") => freedom === "root" || base.coordinates[freedom] != null;
  let calls = 0;
  let rounds = 0;
  const work: unknown[] = [];
  const counted = { ...timed, passes: { ...passes, solvePose: (...args: Parameters<typeof passes.solvePose>) => {
    ++calls;
    const answer = passes.solvePose(...args);
    if (answer.value) rounds += answer.value.rounds;
    const request = args[1];
    work.push({
      unit: args[0], side: args[1].side, success: answer.success,
      columns: request.part.unknowns.map(({ body, root, coordinates }) => [body, root, coordinates.length]),
      budget: request.rounds, pairs: request.solids?.pairs.length ?? 0, masses: request.masses.length,
      bounded: request.rates !== null, travel: request.reach !== null,
      requested: Array.from(request.part.statements, (number) => {
        const one = request.staging.statements[number]!;
        return [number, one.address, one.rank];
      }),
      rates: answer.value?.pose.bodies.flatMap((one) => {
        const near = request.near.bodies.find((prior) => prior.body === one.body);
        if (!one.rates || !near?.rates) return [];
        let largest = -1;
        let change = 0;
        for (const [i, rate] of one.rates.entries()) {
          const delta = rate - near.rates[i]!;
          if (Math.abs(delta) <= Math.abs(change)) continue;
          change = delta;
          largest = i;
        }
        const joint = request.staging.bodies[one.body]!.rig.coordinates[largest];
        return [{
          body: one.body, joint: joint?.of, axis: joint?.axis, unit: joint?.unit, change,
          before: near.velocity, after: one.velocity,
        }];
      }),
      rounds: answer.value?.rounds, stopped: answer.value?.stopped,
      yields: answer.value?.yields, misses: answer.value?.answers.filter(({ outcome }) => outcome.type !== "met"),
    });
    return answer;
  } } };
  const solve = (second: number) => {
    const props = { unit: name, open, second, pieces, stated, solved: [] };
    const { pose } = acceptStaged(solveSecond(counted, props));
    return { pose, rates: (rated: "left" | "right") => acceptStaged(solveSecond(counted, { ...props, near: pose, rated })).pose };
  };
  const sample = (pose: IAutoMovieResolvedPose, site: string) => {
    const one = pose.bodies.find((item) => item.body === body)!;
    const { on } = rig.rig.sites!.find(({ id }) => id === site)!;
    assert.equal(on.type, "link");
    const link = rig.links.findIndex(({ id }) => id === on.id);
    const swept = acceptStaged(passes.sweepTree({ rig, pose: one, want: { velocities: true } }));
    const at = frameOfLink(swept.frames, link);
    const arm = AutoMovieGeometryQuaternion.rotateVector(at.rotation, on.frame.position);
    const speed = speedOfPoint(velocityOfLink(swept.velocities!, link), arm);
    return { position: AutoMovieGeometryVector3.add(at.position, arm), speed: AutoMovieGeometryVector3.length(speed), velocity: speed, joints: one.rates! };
  };
  const border = (id: string, site: string, end: "start" | "end", interior?: number) => {
    const contact = contacts.find((one) => one.name === id)!;
    const second = contact[end];
    const direction = end === "start" ? 1 : -1;
    // Use a quarter of the nearest distinct gap. A neighbouring contact
    // cannot stand in for the one that starts or ends at this very knot.
    let gap = contact.end - contact.start;
    for (const time of seconds) if (time !== second) gap = Math.min(gap, Math.abs(time - second));
    const present = (time: number) => activeAt(staging, seconds, time).includes(contact.number);
    assert.ok(gap > 0 && present(second) && present(second + direction * gap / 4) && !present(second - direction * gap / 4));
    const knot = solve(second);
    const held = sample(knot.rates(end === "start" ? "right" : "left"), site);
    const other = sample(knot.rates(end === "start" ? "left" : "right"), site);
    const detail = JSON.stringify({ id, second, calls, rounds, speed: held.speed, height: held.position.y, velocity: held.velocity, work });
    assert.ok(calls > 0 && held.joints.length === rig.coordinates.length && other.joints.length === held.joints.length, detail);
    assert.ok(AutoMovieGeometryVector3.distance(held.position, other.position) < 1e-8, detail);
    assert.ok(Math.abs(held.position.y) <= staging.staging.tolerance.distance && held.speed <= 1e-8, detail);
    if (interior !== undefined) {
      assert.ok(contact.start < interior && interior < contact.end);
      const inside = sample(solve(interior).pose, site);
      const reading = JSON.stringify({ id, second, interior, calls, rounds, velocity: inside.velocity, speed: inside.speed,
        position: inside.position, held: held.position, work });
      assert.ok(AutoMovieGeometryVector3.distance(inside.position, held.position) <= staging.staging.tolerance.distance, reading);
      assert.ok(inside.speed <= 1e-8, reading);
    }
    return { second, held, other };
  };
  return { base, border, rig, contacts, solve, sample, work };
}

// These are seconds, not shares of a stride. In the shorter walk the
// left heel has already landed by the second reading. A finite difference
// in the same window still sees no change of supports in either walk.
for (const [h, mass] of [[1.75, 70], [1.55, 52]] as const)
  for (const variant of ["base", "bare"] as const)
    test(`the planted frames stay still across the pressure windows at ${h} m with ${variant}`, () => {
      withTimed(createPersonWalk(h, mass, variant), (timed) => {
        const { contacts, solve, sample, work } = walk(timed, "person", 11);
        const { step } = readWalkFigures(h);
        const heel = 0.62 * step - 0.25 * 0.152 * h;
        const toes = heel + 0.73 * 0.152 * h;
        for (const second of [0.363517, 1.0263439413]) {
          const wanted = second < 1
            ? [{ site: "leftToes", z: toes }]
            : [{ site: "rightToes", z: toes + step },
              ...(h === 1.55 ? [{ site: "leftHeel", z: heel + 2 * step }] : [])];
          for (const offset of [-0.005, -0.001525, 0, 0.001525, 0.005]) {
            const active = activeAt(timed.staging, timed.schedule.seconds, second + offset);
            assert.deepEqual(contacts.filter(({ number }) => active.includes(number)).map(({ name }) => name).sort(),
              wanted.map(({ site }) => site).sort());
          }
          const knot = solve(second);
          for (const side of ["left", "right"] as const) {
            const pose = knot.rates(side);
            for (const { site, z } of wanted) {
              const { position, speed, velocity } = sample(pose, site);
              const x = (site.startsWith("left") ? 1 : -1) * 0.0955 * h;
              const error = { x: position.x - x, y: position.y, z: position.z - z };
              const detail = JSON.stringify({ site, second, side, position, speed, velocity, x, z, work,
                error, distance: AutoMovieGeometryVector3.length(error), greatestAxis: Math.max(Math.abs(error.x), Math.abs(error.y), Math.abs(error.z)) });
              assert.ok(AutoMovieGeometryVector3.distance(position, { x, y: 0, z }) <= timed.staging.staging.tolerance.distance, detail);
              assert.ok(speed <= 1e-8, detail);
            }
          }
        }
      });
    });

for (const [h, mass, second] of [[1.75, 70, 2.59], [1.55, 52, 2.338]] as const)
  for (const variant of ["base", "bare"] as const)
    test(`the last toes stand through ${second} s on a ${h} m walk with ${variant}`, () => {
      withTimed(createPersonWalk(h, mass, variant), (timed) => {
        const { rig, border } = walk(timed, "person", 11);
        assert.ok(Math.abs(rig.mass! - mass) < 1e-8);
        border("leftToesAfter", "leftToes", "start", second);
      });
    });

// Keep the initial place paired with its trunk curve. In the original
// base/bare cases the trunk, head and legs all changed together.
for (const height of [1.655, 1.42])
  for (const trunk of [true, false])
    test(`the right foreleg keeps its supports with only the ${trunk ? "trunk" : "joint"} base at ${height} m`, () => {
      const base = createHorseWalk(height, "base");
      const bare = createHorseWalk(height, "bare");
      const original = trunk ? base : bare;
      const strides = base.statements.find(({ id }) => id === "strides");
      assert.ok(strides?.type === "base" && strides.root);
      const { root, ...joints } = strides;
      const isolated = trunk ? { ...joints, root, keys: [] } : joints;
      assert.ok(trunk ? isolated.keys.length === 0 : isolated.keys.length > 0);
      withTimed({ ...original, statements: [...bare.statements, isolated] }, (timed) => {
        const { border } = walk(timed, "horse", 8);
        const { period } = readHorseWalk(height);
        const release = period * (HORSE_WALK.stance.Fore / HORSE_WALK.period - 0.5);
        border("rightForeBefore", "rightForeHoof", "end", release / 2);
        border("rightForeStands", "rightForeHoof", "start", 0.979 * period / 0.904);
      });
    });

for (const height of [1.655, 1.42])
  for (const phase of ["both", "before", "after", "neither", "bare"] as const)
    test(`the right foreleg keeps its ${phase} supports at ${height} m`, () => {
      const original = createHorseWalk(height, phase === "bare" ? "bare" : "base");
      const before = phase !== "neither" && phase !== "after";
      const after = phase !== "neither" && phase !== "before";
      const stage: IAutoMovieStaging = { ...original, statements: original.statements
        .filter(({ id }) => id !== "rightForeBefore" || before)
        .map((one) => one.type !== "cycle" || after ? one : {
          ...one, members: one.members.filter(({ statements }) => statements.every(({ id }) => id !== "rightForeStands")),
        }) };
      withTimed(stage, (timed) => {
        const { rig, base, border } = walk(timed, "horse", 6 + Number(before) + Number(after));
        const { period } = readHorseWalk(height);
        const reach = period * 0.5;
        const release = period * (HORSE_WALK.stance.Fore / HORSE_WALK.period - 0.5);
        const axis = rig.coordinates.findIndex(({ of, axis }) => of === "rightForeCarpus" && axis === "fold");
        assert.ok(axis >= 0);
        if (before) {
          const lifted = border("rightForeBefore", "rightForeHoof", "end", release / 2);
          assert.ok(Math.abs(lifted.second - release) < 1e-10);
        }
        if (after) {
          const landed = border("rightForeStands", "rightForeHoof", "start", 0.979 * period / 0.904);
          assert.ok(Math.abs(landed.second - reach) < 1e-10);
        }
        if (phase === "bare") return;
        const curve = base.coordinates[axis]!;
        const middle = (reach + release) / 2;
        const [fold, rate] = readTerm(curve, middle, "left");
        assert.ok(Math.abs(fold - 68.7) <= 1e-8);
        assert.ok(Math.abs(readTerm(curve, middle, "right")[1] - rate) <= 1e-8);
        let greatest = -Infinity;
        for (let i = 0; i <= 100; ++i) {
          const second = (0.097 + 0.403 * i / 100) * period;
          greatest = Math.max(greatest, readTerm(curve, second, "right")[0]);
        }
        assert.ok(Math.abs(greatest - 68.7) <= 5.7);
      });
    });
