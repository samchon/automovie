import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieResolvedPieces, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import { scoreMovement } from "../leg-solving/scoreMovement";
import { statementInterval } from "../schedule-setting/statementInterval";
import { linkFrame } from "../staging-reporting/linkFrame";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { createHorseWalk } from "../test/trial/createHorseWalk";
import { createPersonGlass } from "../test/trial/createPersonGlass";
import { createPersonWalk } from "../test/trial/createPersonWalk";
import { playRounds } from "../test/trial/playRounds";

// Keep the original trial graphs. A pose solved in isolation cannot show
// which correction, join or joint stop changed a planted frame.
function play(stage: IAutoMovieStaging, name: string, joints: readonly string[], probes: readonly number[]) {
  const history: unknown[] = [];
  const contacts: unknown[] = [];
  const solves = new Map<string, unknown>();
  const joins = new Map<string, unknown>();
  const meet: unknown[] = [];
  const checks: number[] = [];
  const calls = { solve: 0, join: 0, fold: 0, check: 0 };
  const ids = new WeakMap<object, number>();
  let next = 0;
  const id = (one: object) => {
    if (!ids.has(one)) ids.set(one, ++next);
    return ids.get(one)!;
  };
  // Copy before the next pass can reuse buffers. JSON alone loses infinite scores.
  const snapshot = (row: unknown): unknown => JSON.parse(JSON.stringify(row, (_, value) =>
    typeof value === "number" && !Number.isFinite(value) ? String(value) : value));
  const record = (row: unknown) => history.push(snapshot(row));
  const read = (curve: IAutoMovieStagedCurve, second: number) =>
    (["left", "right"] as const).map((side) => {
      const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        curve.times, second, side, curve.repeats?.count ?? 1);
      const value = new Float64Array(curve.width);
      const rate = new Float64Array(curve.width);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
      const offset = 4 * curve.width * piece;
      return { side, seconds, piece, start: curve.times[piece], end: curve.times[piece + 1],
        value: [...value], rate: [...rate],
        cubic: Array.from(curve.coefficients.slice(offset, offset + 4 * curve.width)) };
    });
  const observe = (staging: ITimed["staging"]) => {
    const body = staging.bodies.findIndex(({ id }) => id === name);
    const glass = staging.bodies.findIndex(({ id }) => id === "glass");
    const axes = staging.bodies[body]!.rig.coordinates.flatMap(({ of, axis, least, most }, index) =>
      joints.includes(of) ? [{ index, of, axis, least, most }] : []);
    const covers = (second: number) => (one: IAutoMovieResolvedPieces) =>
      one.body === body && one.interval.start <= second && second <= one.interval.end;
    const sample = (rows: readonly IAutoMovieResolvedPieces[]) => rows.flatMap((one) => {
      if (one.body !== body && one.body !== glass) return [];
      return probes.filter((t) => one.interval.start <= t && t <= one.interval.end).map((second) => ({
        row: id(one), body: one.body, second, interval: one.interval, holder: one.holder,
        holderAddress: staging.statements[one.holder]?.address ?? null,
        local: one.place && read(one.place, second),
        turn: one.attitude && read(one.attitude, second),
        values: one.body === glass ? [] : axes.map(({ index }) => {
          const curve = one.coordinates[index];
          return curve ? read(curve, second) : one.still[index];
        }),
      }));
    });
    return { body, axes, covers, sample };
  };
  const { timed, movement, checked, playedWays, violations } = playRounds(stage, (passes) => ({
    ...passes,
    solvePose(unit, props) {
      const solve = ++calls.solve;
      const result = passes.solvePose(unit, props);
      if (name === "person" && props.second === 2.36 && probes.includes(props.second)) {
        const glass = props.staging.bodies.findIndex(({ id }) => id === "glass");
        if (glass >= 0) meet.push(snapshot({
          solve, unit, side: props.side, stopped: result.value.stopped,
          near: props.near.bodies.find((one) => one.body === glass)?.root,
          former: props.former?.bodies.find((one) => one.body === glass)?.root,
          solved: result.value.pose.bodies.find((one) => one.body === glass)?.root,
          answers: result.value.answers.map(({ statement, part, outcome }) =>
            [statement, props.staging.statements[statement]?.address.path.at(-1), part, outcome]),
        }));
      }
      if (probes.some((t) => Math.abs(t - props.second) < 0.15)) {
        const { body, axes } = observe(props.staging);
        const pose = result.value.pose.bodies.find((one) => one.body === body);
        const key = `${props.second}/${props.side}`;
        if (pose && probes.includes(props.second) && !solves.has(key))
          solves.set(key, snapshot({ solve, unit, body, second: props.second, side: props.side,
            root: pose.root, values: axes.map(({ index }) => pose.values[index]) }));
        if (pose) record({ solve, unit, body, second: props.second, side: props.side, masses: props.masses,
          root: pose.root, velocity: pose.velocity,
          values: axes.map(({ index }) => [pose.values[index], pose.rates?.[index]]), stopped: result.value.stopped });
      }
      return result;
    },
    placeContacts(unit, props) {
      const result = passes.placeContacts(unit, props);
      for (const { statement, values, at, moved, by } of result.value) {
        const address = props.staging.statements[statement]!.address;
        if (address.path.some((part) => part === "leftForeStands" || part === "leftForeAfter" || part === "rightHolds"))
          contacts.push(snapshot({ unit, statement, address, values: [...values], at, moved, by }));
      }
      record({ unit, contacts: result.value.map(({ statement, values, at, moved, by }) =>
        ({ statement, address: props.staging.statements[statement]!.address, values: [...values], at, moved, by })) });
      return result;
    },
    joinPoses(props) {
      const join = ++calls.join;
      const { body, axes, sample } = observe(props.staging);
      const below = sample(props.base ?? []);
      const knots = props.knots.map(({ second, before, after }) => {
        const a = after.bodies.find((one) => one.body === body);
        const b = before?.bodies.find((one) => one.body === body);
        return { second, body, before: b && { root: b.root, velocity: b.velocity },
          after: a && { root: a.root, velocity: a.velocity },
          values: axes.map(({ index }) =>
            [a?.values[index], a?.rates?.[index], b?.values[index], b?.rates?.[index]]) };
      });
      const result = passes.joinPoses(props);
      const correction = sample(result.value);
      if (name === "person" && probes.includes(2.36)) {
        const glass = props.staging.bodies.findIndex(({ id }) => id === "glass");
        for (const knot of props.knots) {
          if (knot.second !== 2.36) continue;
          const root = knot.after.bodies.find((one) => one.body === glass)?.root;
          if (root) meet.push(snapshot({ join, root,
            before: knot.before?.bodies.find((one) => one.body === glass)?.root,
            delta: correction.filter((row) => row.body === glass && row.second === knot.second)
              .map(({ holder, local }) => ({ holder, values: local?.map(({ value }) => value) })),
          }));
        }
      }
      for (const row of correction) {
        const key = `${row.body}/${row.second}`;
        if (joins.has(key)) continue;
        joins.set(key, snapshot({ join, body: row.body, second: row.second, holder: row.holder,
          interval: row.interval, row: row.row, below: below.filter((one) =>
            one.body === row.body && one.second === row.second).map((one) => one.row),
          values: row.values.map((axis) => Array.isArray(axis) ? axis.map((side) => side.value) : axis) }));
      }
      if (correction.length) record({ join, body, knots, below, correction });
      return result;
    },
    foldMotion(props) {
      const fold = ++calls.fold;
      const result = passes.foldMotion(props);
      record({ fold, input: props.pieces.map(id), corrections: props.corrections.map(id),
        output: result.success ? result.value.map(id) : result.errors.map(({ reason }) => reason) });
      return result;
    },
    measureSupport(props) {
      const result = passes.measureSupport(props);
      if (props.loads) record({ relations: props.contacts.map(({ relation }) => relation),
        mass: props.mass, acceleration: props.acceleration, force: props.force,
        support: result.success ? result.value.loads : result.errors.map(({ reason }) => reason) });
      return result;
    },
    checkBase(unit, props) {
      const check = ++calls.check;
      const result = passes.checkBase(unit, props);
      if (result.success) {
        const { answers, untested } = result.value;
        checks.push(id(result.value));
        const origins = (["requirements", "supports", "clearances"] as const).flatMap((kind) =>
          answers[kind].flatMap((answer) => {
            if (!answer.violations.length && !answer.untested.length) return [];
            const isolated = { requirements: [], supports: [], clearances: [], [kind]: [answer] };
            return [{ kind, asked: answer.asked, untested: answer.untested,
              violations: answer.violations.map(({ statement, of, interval, cells }) =>
                ({ statement, of, interval, first: cells.first, weights: [...cells.weights] })),
              ranks: scoreMovement(props.staging, { answers: isolated }) }];
          }));
        record({ check, unit, checked: id(result.value), rows: props.pieces.map(id), interval: props.interval,
          skippedSupports: props.skipSupports, forces: props.forces, untested, origins, full: scoreMovement(props.staging, result.value) });
      }
      return result;
    },
  }));
  const { pieces, made } = movement;
  const friction = violations.flatMap(({ of, against, interval, worst }) =>
    [of, ...(against ?? [])].flatMap((one) => one.type === "limit" && one.field === "friction"
      ? [{ interval, worst, limit: one.limit, asked: one.asked, contacts: one.contacts }] : []));
  const { staging, schedule: { seconds } } = timed;
  const { body, axes, covers, sample } = observe(staging);
  assert.ok(axes.length, JSON.stringify({ name, joints, available: staging.bodies[body]!.rig.coordinates.map(({ of }) => of) }));
  const relation = (id: string) => {
    const number = staging.statements.findIndex((one) => one.address.path.at(-1) === id);
    assert.ok(number >= 0, id);
    const { frames } = staging.statements[number]!;
    const interval = statementInterval(staging, seconds, number);
    const at = (second: number, side: "left" | "right" = "right") => acceptStaged(frameMotion(timed, pieces, frames.slice(0, 2), second, side))
      .map(({ at }) => at.position);
    return { ...interval, at };
  };
  record({ selected: id(checked), full: scoreMovement(staging, checked),
    loads: movement.masses.flatMap(({ bodies, interval, phase, mass, load }) => probes
      .filter((t) => interval.start <= t && t <= interval.end)
      .map((second) => ({ bodies: [...bodies], interval, phase, mass, second,
        force: load && read(load.force, second), moment: load && read(load.moment, second) }))), rows: pieces.map(id), played: sample(pieces),
    beforeStops: Array.from(made?.beforeStops?.get(body) ?? [], ([axis, curve]) =>
      [axis, probes.map((t) => read(curve, t))]),
    stated: sample(movement.stated), carried: sample(made?.carried.pieces ?? []), beforeKeep: sample(made?.kept.given ?? []),
    afterKeep: sample(made?.kept.pieces ?? []), corrections: sample(movement.corrections) });
  return {
    relation, traces: { name, body, axes, calls, selected: id(checked), checks, contacts, meet,
      solves: [...solves.values()], joins: [...joins.values()], friction, history }, axes,
    root: (second: number, side: "left" | "right" = "right") =>
      acceptStaged(frameMotion(timed, pieces, [linkFrame(body, 0)], second, side))[0]!.at.position,
    at: (second: number) => pieces.filter(covers(second)), ways: playedWays,
  };
}

for (const [height, mass, second, peak, variant] of [
  [1.75, 70, 2.4740923071492427, 2.4724240609490096, "base"],
  [1.75, 70, 2.4740923071492427, 2.4724240609490096, "bare"],
  [1.55, 52, 2.3284275201035625, null, "base"],
  [1.55, 52, 2.3284275201035625, null, "bare"],
] as const)
  test(`played leftToesAfter stays planted through the ankle stop at ${height} m with ${variant}`, () => {
    const probes = peak === null ? [second] : [second, peak];
    const first = height === 1.75 ? 0.012982753524146982 : 0.012218380254040312;
    const worst = height === 1.55 ? 0 : variant === "base" ? 0.4505868464727606 : 0.5013848176175918;
    const { relation, traces } = play(createPersonWalk(height, mass, variant), "person",
      ["leftAnkle", "leftKnee", "leftBall", "leftHip", "waist", "chestJoint", "neck"],
      [...probes, first - 0.005, first, first + 0.005, worst]);
    const toes = relation("leftToesAfter");
    const middle = toes.at((toes.start + toes.end) / 2)[1]!;
    const release = relation("leftHeelAfter").end;
    const sided = (["left", "right"] as const).map((side) => toes.at(release, side)[1]!);
    const readings = probes.map((time) => {
      assert.ok(toes.start < time && time < toes.end);
      const [ground, foot] = toes.at(time);
      return { time, ground, foot, slip: AutoMovieGeometryVector3.distance(foot!, middle) };
    });
    const detail = JSON.stringify({ middle, release, sided, readings, traces });
    for (const toe of sided) {
      expect.soft(Math.abs(toe.y), detail).toBeLessThanOrEqual(0.005);
      expect.soft(AutoMovieGeometryVector3.distance(toe, middle), detail).toBeLessThanOrEqual(0.005);
    }
    assert.ok(Math.abs(middle.y) <= 0.005, detail);
    for (const { foot, slip } of readings) {
      assert.ok(slip <= 0.005, detail);
      assert.ok(Math.abs(foot!.y) <= 0.005, detail);
    }
  });

test("played glass keeps rightHolds and joins leftElbow.roll across the transfer", () => {
  const seam = 1.935658079778605;
  const second = 2.3034426229508194;
  const { relation, traces, axes, at } = play(createPersonGlass(1.75, 70, "base"), "person",
    ["leftElbow", "rightElbow", "rightWrist"], [1.26, seam, second, 2.36]);
  const hold = relation("rightHolds");
  assert.ok(hold.start < second && second < hold.end);
  const [glass, grip] = hold.at(second);
  // The resting relation names the unshifted palm, even after it lifts.
  const palm = relation("rightRests").at(second)[1]!;
  const distance = AutoMovieGeometryVector3.distance(glass!, palm);
  const index = axes.find(({ of, axis }) => of === "leftElbow" && axis === "roll")!.index;
  const sides = (["left", "right"] as const).map((side) => {
    const row = at(seam).find(({ interval }) => side === "left" ? interval.start < seam : interval.end > seam);
    assert.ok(row);
    const curve = row.coordinates[index];
    if (!curve) return { value: row.still[index]! };
    const { piece, seconds } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
      curve.times, seam, side, curve.repeats?.count ?? 1,
    );
    const coefficients = Array.from(curve.coefficients.slice(4 * piece, 4 * piece + 4));
    const value = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, seam, side, value, new Float64Array(1));
    return { value: value[0]!, seconds, coefficients };
  });
  const transfer = [second, 2.36].flatMap((time) => (["left", "right"] as const).map((side) => {
    const [held, hand] = hold.at(time, side);
    const rest = relation("rightRests").at(time, side)[1]!;
    return { time, side, held, hand, rest, error: AutoMovieGeometryVector3.distance(held!, hand!),
      offset: AutoMovieGeometryVector3.distance(hand!, rest) };
  }));
  const detail = JSON.stringify({ glass, palm, grip, distance, seam, sides, transfer, traces });
  const jump = Math.abs(sides[0]!.value - sides[1]!.value);
  expect.soft(jump, detail).toBeLessThanOrEqual(2 ** -30 * Math.max(1, Math.abs(sides[1]!.value)));
  expect.soft(Math.abs(distance - Math.hypot(0.035, 0.02)), detail).toBeLessThanOrEqual(0.005);
  for (const side of ["left", "right"] as const) {
    const [held, hand] = hold.at(2.36, side);
    expect.soft(AutoMovieGeometryVector3.distance(held!, hand!), JSON.stringify({ side, held, hand, traces }))
      .toBeLessThanOrEqual(0.005);
  }
  assert.ok(AutoMovieGeometryVector3.distance(glass!, grip!) <= 0.005, detail);
});

test.each(["base", "bare"] as const)("played leftForeAfter advances one stride and travels on the declared horse path with %s", (variant) => {
  const lowest = 0.044;
  const { relation, traces, at, ways, root } = play(createHorseWalk(1.655, variant), "horse",
    ["leftForeCarpus", "leftForeFetlock"], [0, 0.904, lowest, 0.27]);
  const landings = ["leftForeStands", "leftForeAfter"].map((id) => {
    const contact = relation(id);
    const [target, landed] = contact.at(contact.start);
    const middleSecond = (contact.start + contact.end) / 2;
    const [middleTarget, middle] = contact.at(middleSecond);
    assert.ok(middle && middleTarget);
    const landing = (["left", "right"] as const).filter((side) => side === "right" || contact.start > 0).map((side) => ({
      second: contact.start, side, frames: contact.at(contact.start, side), root: root(contact.start, side),
    }));
    const end = { second: contact.end, side: "left", frames: contact.at(contact.end, "left"),
      root: root(contact.end, "left") };
    const holders = [contact.start, middleSecond, contact.end].map((second) =>
      at(second).map(({ holder, interval }) => ({ second, holder, interval })));
    return { start: contact.start, target, landed, middle, middleTarget, middleSecond, landing, holders, end,
      middleRoot: root(middleSecond), nominal: 0.4065 * 1.655 + (id === "leftForeStands" ? 0 : 1.356) + 0.27 * 1.5,
      reachError: landed!.z - target!.z, drift: middle.z - landed!.z };
  });
  const stride = landings[1]!.middle.z - landings[0]!.middle.z;
  expect.soft(Math.abs(stride - 1.356), JSON.stringify({ variant, landings, stride, traces })).toBeLessThanOrEqual(0.01);
  // The root follows the ground through different stance relations.
  // Its stored place is local to the active holder.
  const first = at(lowest)[0];
  const next = at(0.904)[0];
  assert.ok(first?.place && next?.place, JSON.stringify({ variant, landings, traces }));
  assert.notEqual(first.holder, next.holder);
  const position = root(lowest);
  const initial = root(0);
  const flat = 0.66 * 1.655;
  const detail = JSON.stringify({ landings, stride, initial, position, flat, carried: flat - 0.0101 * 1.655, traces });
  expect.soft(Math.abs(position.z - 1.5 * lowest), detail).toBeLessThanOrEqual(0.01);
  assert.equal(ways.length, 1);
  const carrier = evaluateStagedCurve(ways[0]!.place, lowest);
  assert.ok(Math.abs(carrier[1]! - flat) <= 0.005, detail);
  // The first fore stance lasts 0.54 s. Its overlap with the
  // opposite stance lasts 0.088 s. A quarter period after the
  // trough the trunk is at the crest.
  const rise = variant === "bare" ? 0 : 0.0101 * 1.655;
  const wanted = ways[0]!.carried;
  if (variant === "bare") assert.equal(wanted, undefined);
  else {
    assert.ok(wanted, detail);
    const trough = evaluateStagedCurve(wanted.place, lowest);
    const crest = evaluateStagedCurve(wanted.place, 0.27);
    assert.ok(Math.abs(trough[1]! - (flat - rise)) <= 0.005, detail);
    assert.ok(Math.abs(crest[1]! - (flat + rise)) <= 0.005, detail);
  }
  const high = root(0.27);
  expect.soft(Math.abs(position.y - (flat - rise)), detail).toBeLessThanOrEqual(0.005);
  expect.soft(Math.abs(high.y - (flat + rise)), detail).toBeLessThanOrEqual(0.005);
  assert.ok(Math.abs(high.y - position.y - 2 * rise) <= 0.01, detail);
  for (const side of ["left", "right"] as const) {
    const change = root(0.54, side);
    expect.soft(Math.abs(change.z - 1.5 * 0.54), detail).toBeLessThanOrEqual(0.01);
  }
  assert.ok(AutoMovieGeometryVector3.distance(root(0.54, "left"), root(0.54)) <= 0.005, detail);
});

test("played horse carries the scaled root across a change of holder at 1.42 m", () => {
  const scale = Math.sqrt(1.42 / 1.655);
  const low = 0.044 * scale;
  const high = 0.27 * scale;
  const later = (0.044 + 0.452 * 2) * scale;
  const { ways, root, at, traces } = play(createHorseWalk(1.42, "base"), "horse",
    ["leftForeCarpus", "leftForeFetlock"], [low, high, later]);
  const detail = JSON.stringify(traces);
  assert.notEqual(at(low)[0]!.holder, at(later)[0]!.holder);
  assert.equal(ways.length, 1);
  const way = ways[0]!;
  assert.ok(way.carried, detail);
  for (const second of [low, high, later]) {
    const flat = 0.66 * 1.42;
    const expected = flat + (second === high ? 1 : -1) * 0.0101 * 1.42;
    const position = root(second);
    expect.soft(Math.abs(evaluateStagedCurve(way.place, second)[1]! - flat), detail).toBeLessThanOrEqual(0.005);
    expect.soft(Math.abs(evaluateStagedCurve(way.carried.place, second)[1]! - expected), detail).toBeLessThanOrEqual(0.005);
    expect.soft(Math.abs(position.y - expected), detail).toBeLessThanOrEqual(0.005);
    expect.soft(Math.abs(position.z - 1.5 * scale * second), detail).toBeLessThanOrEqual(0.01);
  }
});
