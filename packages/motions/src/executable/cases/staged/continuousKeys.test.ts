import { AutoMovieArchetypeHandgun, AutoMovieArchetypePart, AutoMovieArchetypeSpinningRod, AutoMovieArchetypeUmbrella } from "@automovie/archetypes";
import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieStagingKeys } from "@automovie/interface";
import { AutoMovieKinematicsEasedStep } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { playActs } from "../../../internal/test/staging/playActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { apparatusCases } from "./apparatusCases";
import { cannonCases } from "./cannonCases";
import { outdoorCases } from "./outdoorCases";
import { inCar } from "./inCar";
import { partModel } from "./partModel";
import { requireFixture } from "./places/requireFixture";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { selfCases } from "./selfCases";
import { EXCAVATOR } from "../../../internal/test/staging/EXCAVATOR";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { vehicleCases } from "./vehicleCases";
import { GROUND_TOP } from "./GROUND_TOP";
import { AXES } from "./AXES";
import { bodySeen } from "./bodySeen";

const { compiler } = useStageCompiler();

function cutAt(name: string, entry: number, exit: number, dump: number, end: number) {
  const row = vehicleCases().find((one) => one.name === name);
  assert.ok(row, name);
  const stage = row.stage("f-average");
  const middle = (entry + exit) / 2;
  const check = (play: ReturnType<typeof playActs>) => {
    for (const [second, radius] of [[entry, EXCAVATOR.boom + 1.5], [exit, EXCAVATOR.boom - 1]] as const) {
      const teeth = play.frame("excavator", "teeth", second);
      assertNear(teeth.position.y, 0, "ground level", 0.001);
      assertNear(teeth.position.z, radius, "reach", 0.001);
    }
    const depth = -play.frame("excavator", "teeth", middle).position.y;
    assert.ok(depth >= 0.15 && depth <= 0.2, `depth ${depth}`);
    const cut = bodySeen.past(onPart("excavator", "teeth"), GROUND_TOP, AXES.down,
      at(STAGE_START.id, middle), { least: 0.15, most: 0.2 });
    assert.deepEqual(stage.statements.find(({ id }) => id === cut.id), cut);
    const conditions = stage.statements.filter(({ type }) => type === "condition");
    assert.equal(conditions.length, 5);
    for (const condition of conditions) {
      const answers = play.report.statements.find(({ statement }) => statement.path.at(-1) === condition.id)?.answers;
      assert.ok(answers?.length && answers.every(({ outcome }) => outcome.type === "met"), condition.id);
      if (condition.id === cut.id)
        for (const { interval } of answers) {
          assertNear(interval.start, middle, "cut begins", 0.001);
          assertNear(interval.end, middle, "cut ends", 0.001);
        }
    }
    for (const second of [dump, end]) {
      const teeth = play.frame("excavator", "teeth", second).position;
      assertNear(teeth.x, EXCAVATOR.boom * Math.sqrt(3) / 2, "swung aside", 0.001);
      assertNear(teeth.y, 2.5, "dump height", 0.001);
      assertNear(teeth.z, EXCAVATOR.boom / 2, "forward reach", 0.001);
    }
    const body = play.motion.bodies.findIndex(({ id }) => id === "excavator");
    const axis = play.motion.bodies[body]!.rig.coordinates.findIndex(({ of }) => of === "bucket");
    assert.ok(axis >= 0);
    const sample = play.reader.read({ second: (dump + end) / 2, rates: true }).bodies[body];
    assert.ok(sample?.type === "present" && sample.rates);
    return sample.rates[axis]!;
  };
  return { stage, check };
}

test("the excavator cannot empty the full bucket in 1.5 seconds", () => {
  const { stage, check } = cutAt("vehicle-excavator-digs", 2, 5, 9.5, 11);
  const { played, errors } = drawActs(stage);
  assert.equal(stage.seconds, 11.2);
  const turn = played.value("excavator", "bucket", 11) - played.value("excavator", "bucket", 9.5);
  assert.ok(turn > 103 && turn > 23 * 1.5, `${turn} degrees in 1.5 s`);
  assert.equal(errors.length, 7);
  assert.ok(errors.every(({ kind }) => kind === "missed"));
  const limits = played.report.limits.filter(({ answer }) => answer.outcome.type !== "met");
  assert.deepEqual([...new Set(limits.map(({ limit }) => [limit.body, limit.part, limit.field].join("/")))].sort((a, b) => a < b ? -1 : a > b ? 1 : 0), [
    "excavator/boom/acceleration", "excavator/boom/speed", "excavator/bucket/acceleration", "excavator/bucket/speed",
    "excavator/stick/acceleration", "excavator/stick/speed", "excavator/swing/acceleration",
  ]);
  const peak = limits.find(({ limit, answer }) => limit.part === "bucket" && limit.field === "speed" &&
    answer.worst !== null && answer.worst > 9.5 && answer.worst < 11);
  assert.ok(peak && peak.answer.worst !== null);
  assert.deepEqual(peak.limit.limit, { value: 23, unit: "deg/s" });
  assertNear(peak.answer.worst, 10.25, "speed witness", 0.001);
  assertNear(check(played), 126.004, "bucket speed in degrees per second", 0.001);
});

test("the excavator cuts below grade and empties at the first lawful millisecond of each phase", () => {
  const times = [0, 2.545, 6.624, 13.119, 16.964, 25.182];
  const { stage, check } = cutAt("vehicle-excavator-rated-dig", times[1]!, times[2]!, times[4]!, times[5]!);
  const play = playActs(stage);
  const peak = check(play);
  assert.ok(peak > 22.998 && peak <= 23, `rated bucket speed ${peak}`);
  const group = stage.statements.find(({ id }) => id === "excavator goes");
  assert.ok(group?.type === "group");
  const original = cutAt("vehicle-excavator-digs", 2, 5, 9.5, 11).stage.statements.find(({ id }) => id === "excavator goes");
  assert.ok(original?.type === "group");
  const shape = AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "share", share: 1 } });
  assert.ok(shape.success);
  const { greatest, bends, thirds } = shape.value;
  const curvature = bends[0] * thirds[0];
  const seconds = times.map(() => 0);
  for (const [index, joint] of ["swing", "boom", "stick", "bucket"].entries()) {
    const keys: IAutoMovieStagingKeys = findStatement(group, "way/keys" + index, "keys");
    const originalKeys: IAutoMovieStagingKeys = findStatement(original, "way/keys" + index, "keys");
    assert.deepEqual(keys.keys.map((key) => key.values), originalKeys.keys.map((key) => key.values));
    assert.equal(keys.keys.length, times.length);
    assert.equal(keys.pace.type, "eased");
    const speed = [59.4, 16, 23, 23][index]!;
    let previous = 0;
    for (const [i, key] of keys.keys.entries()) {
      const value = key.values[0]!;
      assert.equal(value.of, joint);
      assert.ok(typeof value.value === "number");
      assert.deepEqual(key.at, at("@Travel/begin", times[i]!));
      assertNear(play.value("excavator", joint, times[i]!), value.value, joint, 0.5);
      if (i > 0) {
        const distance = Math.abs(value.value - previous);
        seconds[i] = Math.max(seconds[i]!, distance * greatest / speed, Math.sqrt(distance * curvature / (speed / 2)));
      }
      previous = value.value;
    }
  }
  assert.deepEqual(seconds.map((s) => Math.ceil(s * 1000)), times.map((t, i) => Math.round((t - (times[i - 1] ?? 0)) * 1000)));
});

/** Isolate the authored keys on their own model, with seconds counted from the act's begin. */
function keyedMotion(cases: readonly IStagedCase[], name: string, act: string, path: string) {
  const row = cases.find((one) => one.name === name);
  assert.ok(row);
  const stage = row.stage("f-average");
  const group = stage.statements.find(({ id }) => id === act);
  assert.ok(group?.type === "group");
  const keys = findStatement(group, path, "keys");
  const seconds = secondsOf(group);
  const body = stage.bodies.find(({ id }) => id === keys.body);
  assert.ok(body);
  const play = playActs({
    bodies: [{
      ...body, fixed: true,
      start: body.start ?? { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }],
    declarations: stage.declarations ?? [],
    statements: [{ ...keys, keys: keys.keys.map((key) => ({
      ...key, at: { ...STAGE_START, offset: seconds(key.at) },
    })) }],
  });
  const rig = play.motion.bodies[0]!.rig;
  const axis = (name: string, direction?: string) => {
    const control = rig.rig.controls?.[name];
    const index = rig.coordinates.findIndex(({ of, axis }) =>
      of === (control?.target ?? name) && axis === (control?.axisId ?? direction ?? axis));
    assert.ok(index >= 0, name);
    return index;
  };
  const rates = (second: number) => {
    const sample = play.reader.read({ second, rates: true }).bodies[0];
    assert.ok(sample?.type === "present" && sample.rates);
    return sample.rates;
  };
  const ratesAt = (second: number, side: "left" | "right") => {
    const sample = play.reader.read({ second, side, rates: true }).bodies[0];
    assert.ok(sample?.type === "present" && sample.rates);
    return sample.rates;
  };
  return { axis, rates, ratesAt, times: keys.keys.map((key) => seconds(key.at)), count: keys.keys.length, value: (name: string, second: number, axis?: string) => play.value(body.id, name, second, axis) };
}

test("the rope passes twice through its lowest point without stopping", () => {
  const rope = keyedMotion(apparatusCases(), "rope-swing-and-land", "rope goes", "way/keys0");
  const swing = rope.axis("swing");
  for (const [second, sign] of [[2.05, -1], [2.53, -1], [3.95, 1]] as const) {
    assertNear(rope.value("swing", second), second === 2.53 ? -25 : 0, "swing", 0.01);
    assert.ok(sign * rope.rates(second)[swing]! > 0, `swing stopped at ${second}`);
  }
  assertNear(rope.rates(3)[swing]!, 0, "turning point", 0.001);
});

test.each([
  ["outdoor-shovel-dig", 2215, 0.25, ["shovel"]],
  ["outdoor-plant-seedling", 1344.12, 0.15, ["trowel", "seedling"]],
] as const)("%s retains fixed earth, the digging tools and both layers", (name, kg, depth, tools) => {
  const row = outdoorCases().find((one) => one.name === name);
  assert.ok(row);
  const input = row.stage("f-average");
  const earth = input.bodies.find(({ id }) => id === "earth");
  assert.ok(earth?.fixed);
  const model = input.declarations?.find((one) => one.type === "part-model" && one.id === "earth");
  assert.ok(model?.type === "part-model");
  const masses = compiler().model.product(model, { type: "masses" });
  assert.ok(masses.success, JSON.stringify(masses));
  assertNear(Object.values(masses.value).reduce((sum, value) => sum + value, 0), kg, "fixed earth mass", 1e-9);
  assert.deepEqual(earth.layers?.map(({ id, on, parts }) => [id, on, parts]), [
    ["loose", "hole", ["bottom:bottom"]], ["heap", "level", ["left:left", "right:right", "far:far", "near:near"]],
  ]);
  assert.deepEqual(earth.layers?.[0]?.by?.map(({ body }) => body), tools);
  const tool = input.bodies.find(({ id }) => id === tools[0]);
  assert.deepEqual(tool?.layers?.map(({ id, on, parts }) => [id, on, parts]), [
    ["load", tools[0] === "shovel" ? "face" : "scoopBlade", ["blade:blade"]],
  ]);
  for (const body of [earth, tool]) {
    assert.ok(body);
    const declaration = input.declarations?.find((one) => one.type === "part-model" && one.id === body.id);
    assert.ok(declaration?.type === "part-model");
    const reader = requireFixture(compiler().model.prepare(declaration, { tables: ["pose"], sites: [] }));
    try {
      const pose = requireFixture(reader.read({ type: "pose", state: {} }));
      for (const layer of body.layers ?? [])
        for (const part of layer.parts ?? [])
          assert.equal(pose.parts.filter(({ id }) => id === part).length, 1, part);
    } finally {
      reader.close();
    }
  }
  const played = playActs(input);
  assert.ok(input.seconds !== undefined && input.seconds > 0);
  for (const second of [input.seconds, 0, input.seconds / 2, 0]) {
    assertNear(played.frame("earth", "level", second).position.y, 0, "fixed rim", 1e-6);
    assertNear(played.frame("earth", "hole", second).position.y, -depth, "fixed bottom", 1e-6);
  }
});

test("a rod keeps the tip and the crank across the guide count limits", () => {
  for (const guides of [0, 5, 16, 5, 0]) {
    const rod = AutoMovieArchetypePart.model("rod", AutoMovieArchetypePart.use(
      AutoMovieArchetypeSpinningRod.part({ length: 2.1, kg: 0.4, guides }),
    ));
    const sites = compiler().model.product(rod, { type: "affordances" });
    assert.ok(sites.success, JSON.stringify(sites));
    for (const name of ["tip", "grip", "crankGrip"])
      assert.equal(sites.value.filter(({ id }) => id === name).length, 1);
    const dimensions = compiler().model.product(rod, { type: "dimensions" });
    assert.ok(dimensions.success);
    assert.equal(dimensions.value.guides, guides);
    const reader = requireFixture(compiler().model.prepare(rod, { tables: ["pose"], sites: [] }));
    try {
      const pose = requireFixture(reader.read({ type: "pose", state: {} }));
      const rings = pose.parts.filter(({ id }) => /^guide\d+:/.test(id));
      // Each 8 mm hoop has twenty straight pieces around one mount.
      assert.equal(rings.length, guides * 20);
      for (let i = 0; i < guides; ++i) {
        const name = `guide${i}`;
        const pieces = rings.filter(({ id }) => id.startsWith(`${name}:`));
        assert.deepEqual(pieces.map(({ id }) => id),
          Array.from({ length: 20 }, (_, index) => `${name}:${JSON.stringify([name, index])}`));
        // The centres divide the 1.92 m blank above the 18 cm handle into equal spans.
        const height = pieces.reduce((sum, { transform }) => {
          assert.ok(transform, name);
          return sum + transform.translation.y;
        }, 0) / pieces.length;
        assertNear(height, 0.18 + (i + 1) * 1.92 / (guides + 1), name, 1e-9);
      }
    } finally {
      reader.close();
    }
  }
});

test("published moving faces follow the cabin, runner and trigger controls and return to rest", () => {
  const key = inCar.sedan("key", []).declaration;
  const button = inCar.sedan("button", []).declaration;
  assert.ok(key.type === "part-model" && button.type === "part-model");
  const umbrella = partModel("umbrella", AutoMovieArchetypeUmbrella.part({ gripDiameter: 0.032, open: false }));
  const gun = partModel("gun", AutoMovieArchetypeHandgun.part({
    frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: 0.012,
  }));
  for (const [model, control, site, travel] of [
    [key, "ignition", "ignitionGrip", 75], [key, "brakePedal", "brakePedalFace", 0.03],
    [key, "hornPad", "hornFace", 0.004], [button, "startButton", "startButtonFace", 0.003],
    [umbrella, "runner", "runner", 0.23], [gun, "trigger", "triggerFace", 0.012],
  ] as const) {
    const reader = requireFixture(compiler().model.prepare(model, { tables: ["pose"], sites: [site] }));
    try {
      const atValue = (value: number) => {
        const pose = requireFixture(reader.read({ type: "pose", state: { [control]: [value] } }));
        const matches = pose.affordances.filter(({ id }) => id === site);
        assert.equal(matches.length, 1, site);
        return matches[0]!.frame;
      };
      const rest = atValue(0);
      for (const value of [travel, travel / 2]) {
        const moved = atValue(value);
        if (control === "ignition")
          assertNear(AutoMovieGeometryQuaternion.angle(rest.rotation, moved.rotation), value * Math.PI / 180, site, 1e-6);
        else assertNear(distanceOf(rest.translation, moved.translation), value, site, 1e-6);
        if (control === "trigger") {
          assertNear(moved.translation.z, rest.translation.z - value, "trigger face moves inward", 1e-6);
          assertNear(AutoMovieGeometryQuaternion.rotateVector(moved.rotation, AXES.up).z, 1, "trigger faces forward", 1e-6);
        }
      }
      assert.deepEqual(atValue(0), rest, site);
    } finally {
      reader.close();
    }
  }
});

test("the reel winds past half a turn and stops while the rod twitches", () => {
  const reel = keyedMotion(outdoorCases(), "outdoor-reel", "winds", "way/drives");
  const crank = reel.axis("crank");
  assertNear(reel.value("crank", 1.1), 180, "half turn", 0.01);
  assert.ok(reel.rates(1.1)[crank]! > 0, "stopped at half a turn");
  for (const second of [2.1, 2.35, 2.75]) {
    assertNear(reel.value("crank", second), 540, "pause", 0.01);
    assertNear(reel.rates(second)[crank]!, 0, "paused speed", 0.001);
  }
  for (const [second, angle] of [[1.1, 180], [2.1, 540], [2.35, 540], [2.75, 540], [3.95, 1260]] as const)
    assertNear(reel.value("rotor", second), angle, "coupled rotor", 0.01);
  assertNear(reel.value("crank", 3.95), 1260, "two further turns", 0.01);
});

test("the recoil and both wheels slow uniformly to rest from two keys", () => {
  const gun = keyedMotion(cannonCases(), "cannon-pull-lanyard", "gun rolls back", "way/plays");
  const radius = 57 * 0.0254 / 2;
  const duration = 0.9;
  for (const second of [0, 0.15, 0.3, 0.45, 0.675, duration]) {
    const t = second / duration;
    const rates = gun.rates(second);
    for (const name of ["recoil", "leftSpin", "rightSpin"]) {
      const distance = name === "recoil" ? 1.6 : -1.6 / radius * (180 / Math.PI);
      assertNear(gun.value(name, second), distance * t * (2 - t), name + " at " + second, 1e-5);
      assertNear(rates[gun.axis(name)]!, 2 * distance * (1 - t) / duration, name + " speed at " + second, 1e-5);
    }
  }
  assert.equal(gun.count, 2);
});

test("the neck rolls twice with flexion a quarter cycle from abduction, without a pause", () => {
  const neck = keyedMotion(selfCases(), "self-neck-roll", "rolls", "way/plays");
  const flexion = neck.axis("neck", "flexion");
  const abduction = neck.axis("neck", "abduction");
  assert.notEqual(flexion, abduction, "flexion and abduction name different coordinates");
  assert.ok(flexion >= 0 && abduction >= 0, "both neck axes exist");
  for (let step = 1; step < 24; ++step) {
    const second = 0.4 + step / 10;
    const rates = neck.rates(second);
    assert.ok(AutoMovieGeometryMath.hypot(rates[flexion]!, rates[abduction]!) > 0, `rest at ${second}`);
    assert.ok(Math.abs(neck.value("neck", second, "flexion")) <= 15.01, `tilt beyond its turn at ${second}`);
    assert.ok(Math.abs(neck.value("neck", second, "abduction")) <= 12.01, `side beyond its turn at ${second}`);
  }
  // Front, left, back and right, 0.3 s apart in a cycle of 1.2 s.
  const poses = [[15, 0], [0, -12], [-15, 0], [0, 12]] as const;
  for (let quarter = 0; quarter <= 8; ++quarter) {
    const second = neck.times[quarter + 1]!;
    assertNear(second, 0.4 + quarter * 0.3, "authored quarter", 1e-12);
    const [tilt, side] = poses[quarter % 4]!;
    assertNear(neck.value("neck", second, "flexion"), tilt, `tilt at ${second}`, 0.01);
    assertNear(neck.value("neck", second, "abduction"), side, `side at ${second}`, 0.01);
    // The first and the last front join the upright neck, where a coordinate has not moved yet or comes to rest.
    if (quarter === 0 || quarter === 8) continue;
    const rates = neck.rates(second);
    const [turns, passes] = quarter % 2 === 0 ? [flexion, abduction] : [abduction, flexion];
    assertNear(rates[turns]!, 0, `turning point at ${second}`, 0.001);
    assert.ok(Math.abs(rates[passes]!) > 0, `both arrest at ${second}`);
  }
  // Through-speed at the seven interior turns: the passing axis alternates flexion and
  // abduction, with signs negative, positive, positive, negative, negative, positive,
  // positive. Each played one-sided rate at the key is compared with a four-point
  // one-sided derivative of the played positions on the same side, exact for a cubic.
  // The stencil spans 3h = 0.03 s inside the 0.3 s segment; its fourth difference is
  // checked independently on both sides as a consistency condition. With h = 0.01 s and
  // positions within 15 degrees, the formula roundoff is below 1e-9 deg/s and the time
  // arithmetic roundoff is below 1e-8 deg/s, so 1e-6 deg/s (and 1e-6 relative) is ample.
  const signs = [-1, 1, 1, -1, -1, 1, 1] as const;
  const h = 0.01;
  const epsilon = 1e-4;
  const derivative = 1e-6;
  const forward = (f0: number, f1: number, f2: number, f3: number): number =>
    (-11 * f0 + 18 * f1 - 9 * f2 + 2 * f3) / (6 * h);
  const backward = (f0: number, fm1: number, fm2: number, fm3: number): number =>
    (11 * f0 - 18 * fm1 + 9 * fm2 - 2 * fm3) / (6 * h);
  const checkThrough = (rate: number, expected: number, sign: number, what: string): void => {
    assert.ok(sign * expected > derivative, `${what}: derivative ${expected}`);
    assert.ok(sign * rate > derivative, `${what}: stopped or reversed rate ${rate}`);
    assertNear(rate, expected, what, Math.max(derivative, Math.abs(expected) * 1e-6));
  };
  for (let quarter = 1; quarter <= 7; ++quarter) {
    const second = neck.times[quarter + 1]!;
    assertNear(second, 0.4 + quarter * 0.3, "authored quarter", 1e-12);
    const passing = quarter % 2 === 1 ? flexion : abduction;
    const axis = quarter % 2 === 1 ? "flexion" : "abduction";
    const sign = signs[quarter - 1]!;
    const value = (at: number): number => neck.value("neck", at, axis);
    const f0 = value(second);
    const f1 = value(second + h), f2 = value(second + 2 * h), f3 = value(second + 3 * h), f4 = value(second + 4 * h);
    const m1 = value(second - h), m2 = value(second - 2 * h), m3 = value(second - 3 * h), m4 = value(second - 4 * h);
    assertNear(f0 - 4 * f1 + 6 * f2 - 4 * f3 + f4, 0, `right cubic piece at ${second}`, 1e-9);
    assertNear(f0 - 4 * m1 + 6 * m2 - 4 * m3 + m4, 0, `left cubic piece at ${second}`, 1e-9);
    const right = forward(f0, f1, f2, f3);
    const left = backward(f0, m1, m2, m3);
    const rateRight = neck.ratesAt(second, "right")[passing]!;
    const rateLeft = neck.ratesAt(second, "left")[passing]!;
    checkThrough(rateRight, right, sign, `right ${axis} through-speed at ${second}`);
    checkThrough(rateLeft, left, sign, `left ${axis} through-speed at ${second}`);
    const after = second + epsilon, before = second - epsilon;
    assert.ok(before - 3 * h > neck.times[quarter]! && after + 3 * h < neck.times[quarter + 2]!);
    checkThrough(neck.rates(after)[passing]!,
      forward(value(after), value(after + h), value(after + 2 * h), value(after + 3 * h)), sign, `right ${axis} rate at ${after}`);
    checkThrough(neck.rates(before)[passing]!,
      backward(value(before), value(before - h), value(before - 2 * h), value(before - 3 * h)), sign, `left ${axis} rate at ${before}`);
    const [turns, passes] = quarter % 2 === 0 ? [flexion, abduction] : [abduction, flexion];
    assertNear(neck.ratesAt(second, "left")[turns]!, 0, `left turning rate at ${second}`, 0.001);
    assertNear(neck.ratesAt(second, "right")[turns]!, 0, `right turning rate at ${second}`, 0.001);
    assert.ok(Math.abs(neck.ratesAt(second, "left")[passes]!) > 1e-6, `left passing rate at ${second}`);
    assert.ok(Math.abs(neck.ratesAt(second, "right")[passes]!) > 1e-6, `right passing rate at ${second}`);
  }
  // The through-speed check rejects stopped and reversed controls.
  assert.throws(() => checkThrough(0, 20, 1, "stopped"), /stopped or reversed/);
  assert.throws(() => checkThrough(-20, 20, 1, "reversed"), /stopped or reversed/);
});
