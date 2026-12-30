import type { IAutoMovieRig, IAutoMovieStagedCurve, IAutoMovieStagedEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionChecking } from "../../services/AutoMovieKinematicsMotionChecking";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { relateBodies } from "../test/relateBodies";
import { standBodies } from "../test/standBodies";
import { checkSeams } from "./checkSeams";
import { SEAM_ROUNDING } from "./SEAM_ROUNDING";

function join(
  rig: IAutoMovieRig,
  second: number,
  a: readonly number[],
  b: readonly number[],
  impact: boolean,
  rate: readonly number[] = [],
  end: number = 1,
) {
  const asked = relateBodies({ bodies: [{ rig }], relations: [], end });
  const events: readonly IAutoMovieStagedEvent[] = impact ? [{
    second, statement: { path: ["meets"], passes: [] }, kind: "impact", bodies: Int32Array.of(0),
    relation: -1, normal: null, point: null, impulse: null, speed: 0.1,
  }] : [];
  // The second piece returns to b at its far end, keeping both knots admissible.
  const attitude: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0, second, end),
    coefficients: Float64Array.from([
      ...a.flatMap((v) => [v, 0, 0, 0]),
      ...b.flatMap((v, i) => [v, rate[i] ?? 0, -(rate[i] ?? 0) / (end - second), 0]),
    ]),
  };
  const answer = AutoMovieKinematicsMotionWriting.write({
    ...asked, events, loose: [], pieces: [{ ...standBodies(asked)[0]!, attitude }],
  });
  const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: answer.value }));
  const sides = (["left", "right"] as const).map((side) => {
    const placed = player.read({ second, side, rates: true }).bodies[0]!;
    assert.equal(placed.type, "present");
    assert.ok(placed.velocities);
    return { attitude: placed.frames.slice(3, 7), turn: placed.velocities.slice(3, 6) };
  });
  const length = (field: "attitude" | "turn"): number => Math.sqrt(sides[0]![field].reduce((sum, v, i) => {
    const difference = v - sides[1]![field][i]!;
    return sum + difference * difference;
  }, 0));
  return { errors: answer.success ? [] : answer.errors, jump: 2 * length("attitude"), speed: length("turn") };
}

test.each([8, 16])("writing %i uninterrupted roots does no playback preparation beyond validation", (size) => {
  const asked = relateBodies({
    bodies: Array.from({ length: size }, (_, i) => ({ id: "body" + i, rig: GROUND_RIG })),
    relations: [], end: 1,
  });
  let visits = 0;
  const bodies = asked.staging.bodies.map((body) => ({
    ...body, rig: new Proxy(body.rig, {
      get(target, key, receiver) {
        if (key === "whole") ++visits;
        return Reflect.get(target, key, receiver);
      },
    }),
  }));
  const written = acceptStaged(AutoMovieKinematicsMotionWriting.write({
    ...asked, staging: { ...asked.staging, bodies }, pieces: standBodies(asked), events: [], loose: [],
  }));
  const total = visits;
  visits = 0;
  acceptStaged(AutoMovieKinematicsMotionChecking.check({ motion: written }));
  assert.equal(written.bodies.length, size);
  assert.equal(total, visits);
});

test.each([8, 16])("simultaneous instants cannot propagate a blow among %i roots", (size) => {
  const { staging, motion } = playStated({
    end: 1, statements: [],
    bodies: Array.from({ length: size }, (_, i) => ({
      id: "root" + i, rig: GROUND_RIG, place: {
        kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
        coefficients: Float64Array.from({ length: 24 }, (_, k) => k === 13 ? 1 : 0),
      },
    })),
  });
  let scans = 0;
  const events = motion.bodies.map((_, body): IAutoMovieStagedEvent => ({
    second: 0.5, statement: { path: ["clock" + body], passes: [] }, kind: "instant",
    bodies: Int32Array.of(body), relation: -1, normal: null, point: null, impulse: null, speed: null,
  }));
  const reasons: string[] = [];
  checkSeams(staging, { ...motion, get relations() { ++scans; return motion.relations; } }, events,
    () => assert.fail("no handover"), ({ reason }) => reasons.push(reason));
  assert.equal(reasons.length, size);
  reasons.forEach((reason, i) => assert.ok(reason.includes("instant of clock" + i)));
  assert.equal(scans, 0);
});

test.each([8, 16])("impact seams read only their own participants among %i simultaneous events", (size) => {
  const attitude: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times: Float64Array.of(0, 0.5, 1),
    coefficients: Float64Array.from([
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0.5, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
    ]),
  };
  const { staging, motion } = playStated({
    end: 1, statements: [],
    bodies: Array.from({ length: size }, (_, i) => ({ id: "slab" + i, rig: GROUND_RIG, attitude })),
  });
  let reads = 0;
  const events = motion.bodies.map((_, body): IAutoMovieStagedEvent => {
    const participants = Int32Array.of(body);
    return {
      second: 0.5, statement: { path: ["strike" + body], passes: [] }, kind: "impact",
      get bodies() { ++reads; return participants; },
      relation: -1, normal: null, point: null, impulse: null, speed: 1,
    };
  });
  for (const count of [size, size - 1, size]) {
    reads = 0;
    const failures: string[] = [];
    checkSeams(staging, motion, events.slice(0, count), () => assert.fail("no holder cuts"),
      ({ reason }) => failures.push(reason));
    assert.equal(failures.length, size - count);
    if (count < size) assert.match(failures[0]!, new RegExp("rate of the attitude.*slab" + count));
    assert.ok(reads <= 2 * count, String(reads));
  }
});

describe("Continuity of played attitudes", (): void => {
  test.each([1, 2])("a final cut survives pooling of equal stationary pieces and shuffled state reads (%i per curve)", (count) => {
    const asked = relateBodies({ bodies: [{ id: "first", rig: GROUND_RIG }, { id: "second", rig: GROUND_RIG }], relations: [], end: 1 });
    const base = standBodies(asked);
    const pieces = base.map((one, index) => ({
      ...one, place: {
        ...base[0]!.place!,
        times: Float64Array.from({ length: count + 1 }, (_, i) => i / count),
        coefficients: new Float64Array(12 * count),
        terminal: Float64Array.of(index + 1, 0, 0),
      },
    }));
    const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({ ...asked, pieces, events: [], loose: [] }));
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    const requests = (["right", "left", "right"] as const).map((side) => ({ second: 1, side, rates: true }));
    const samples = player.batch(requests);
    requests.forEach((request, i) => {
      const state = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion, ...request }));
      player.read(request).bodies.forEach((body, index) => {
        assert.equal(body.type, "present");
        assert.equal(body.frames[0], request.side === "left" ? 0 : index + 1);
        assert.deepEqual(samples[i]!.bodies[index], body);
        assert.deepEqual(state.bodies[index]!.sample, body);
      });
    });
  });

  test("constant pieces keep the gain of each pass in both the root and a joint", () => {
    const asked = relateBodies({ bodies: [{ rig: EXCAVATOR_RIG }], relations: [], end: 2 });
    const one = standBodies(asked)[0]!;
    const times = Float64Array.of(0, 0.5, 1);
    const place = {
      ...one.place!, times, coefficients: new Float64Array(24),
      repeats: { count: 2, rise: Float64Array.of(0.25, 0, 0) },
    };
    const joint: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: new Float64Array(8),
      repeats: { count: 2, rise: Float64Array.of(5) },
    };
    const coordinates = one.coordinates.map((curve, index) => index === 0 ? joint : curve);
    const written = AutoMovieKinematicsMotionWriting.write({
      ...asked, pieces: [{ ...one, place, coordinates }], events: [], loose: [],
    });
    // Both jumps are real and need findings even when the input omitted the event.
    assert.ok(!written.success);
    assert.ok(written.errors.filter(({ kind, value }) =>
      kind === "conflict" && Array.isArray(value) && value[0] === 1).length >= 2);
    const motion = written.value;
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
    for (const [second, side, pass] of [[2, "left", 1], [1, "left", 0], [1, "right", 1]] as const) {
      const body = player.read({ second, side, rates: true }).bodies[0]!;
      assert.equal(body.type, "present");
      assert.equal(body.frames[0], 0.25 * pass);
      assert.equal(body.values[0], 5 * pass);
      assert.equal(body.rates![0], 0);
      const state = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion, second, side }));
      assert.deepEqual(state.bodies[0]!.sample, body);
    }
  });
  // Measured adjacent knot coefficients at an impact, in XYZW order.
  const pairs = [
    [[0.5788050086146725, 0.3816693160418224, 0.44408783594562445, 0.5675368493771311],
      [0.5788053598798716, 0.3816695476693071, 0.4440881054536622, 0.5675371938039093]],
    [[0.5788050086146105, 0.38166931604218174, 0.4440878359455127, 0.5675368493770402],
      [0.5788053598798095, 0.38166954766966643, 0.4440881054535504, 0.5675371938038184]],
  ] as const;
  for (const [i, [a, b]] of pairs.entries()) test(`measured impact ${i} preserves its direction across both sides`, (): void => {
    const result = join(i === 0 ? GROUND_RIG : EXCAVATOR_RIG, 0.17473251665497805, a, b, true);
    assert.ok(result.jump <= SEAM_ROUNDING, JSON.stringify(result));
    assert.equal(result.speed, 0);
    assert.deepEqual(result.errors, [], JSON.stringify(result));
  });

  test("a partner's root keeps its direction at a measured contact", (): void => {
    const result = join(
      EXCAVATOR_RIG,
      1.0742500000000001,
      [0.000008337841815663818, 0.9999252448135932, 0.01156124393411524, -0.003979978998355966],
      [0.000008337841824505366, 0.9999252458739263, 0.011561243946374925, -0.003979979002576383],
      true,
      [],
      2,
    );
    assert.ok(result.jump <= SEAM_ROUNDING, JSON.stringify(result));
    assert.equal(result.speed, 0);
    assert.deepEqual(result.errors, []);
  });

  const level = [0, 0, 0, 1];
  test("opposite signs describe the same stationary rotation", (): void => {
    const result = join(GROUND_RIG, 0.5, level, [0, 0, 0, -1], false, [0, 0, 0, 0.3]);
    assert.equal(result.jump, 0);
    assert.equal(result.speed, 0);
    assert.deepEqual(result.errors, []);
  });

  test("a radial derivative gives no angular speed or seam", (): void => {
    const result = join(EXCAVATOR_RIG, 0.5, level, level, false, [0, 0, 0, -0.3]);
    assert.equal(result.jump, 0);
    assert.equal(result.speed, 0);
    assert.deepEqual(result.errors, []);
  });

  test("an impact still cannot hide a turn just above the rounding limit", (): void => {
    const result = join(GROUND_RIG, 0.5, level, [SEAM_ROUNDING, 0, 0, 1], true);
    assert.ok(result.jump > SEAM_ROUNDING);
    assert.equal(result.errors.length, 1);
    assert.match(JSON.stringify(result.errors), /value of the attitude/iu);
  });

  test("a real change in angular speed needs an event even when the value agrees", (): void => {
    for (const hit of [false, true]) {
      const result = join(GROUND_RIG, 0.25, level, level, hit, [0, 0.25, 0, -0.2]);
      assert.equal(result.jump, 0);
      assert.ok(result.speed > 0.5);
      if (hit) assert.deepEqual(result.errors, []);
      else {
        assert.equal(result.errors.length, 1);
        assert.match(JSON.stringify(result.errors), /rate of the attitude/iu);
      }
    }
  });
});
