import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readStillRigs } from "../../../internal/test/matrix/readStillRigs";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { conveyanceCases } from "./conveyanceCases";

useStageCompiler();

test("both landing leaves follow the car doors only at their own stop", (): void => {
  const lift = conveyanceCases().find(({ name }) => name === "conveyance-lift-landings");
  assert.ok(lift);
  const play = playActs(lift.stage("f-average"));
  const origin = play.frame("car", null, 0).position;
  for (const [second, height] of [[0, 0], [3, 0], [4, 0.6], [5, 2.4], [6, 3], [7.6, 3]] as const) {
    const car = play.frame("car", null, second).position;
    assertNear(car.x, origin.x, "car stays between guides");
    assertNear(car.z, origin.z, "car stays behind the landing");
    assertNear(car.y - origin.y, height, "car travel");
    for (const stop of ["lobby", "upper"]) {
      const fixed = play.frame(stop, null, 0).position;
      const landing = play.frame(stop, null, second).position;
      assertNear(landing.y, fixed.y, `${stop} fixed height`);
      assertNear(landing.z, fixed.z, `${stop} fixed doorway`);
    }
  }
  for (const [second, lobby, upper] of [[1.5, 0.4, 0], [4.5, 0, 0], [7.4, 0, 0.4]] as const) {
    for (const joint of ["leftDoor", "rightDoor"]) {
      assertNear(play.value("car", joint, second), lobby + upper, `car ${joint} at ${second}`);
      assertNear(play.value("lobby", joint, second), lobby, `lobby ${joint} at ${second}`);
      assertNear(play.value("upper", joint, second), upper, `upper ${joint} at ${second}`);
    }
  }
});

function playground(name: string, joint: string, caseName = name) {
  const row = conveyanceCases().find((one) => one.name === "conveyance-" + caseName);
  assert.ok(row);
  const stage = row.stage("f-average");
  if (name === "roundabout") assert.equal(stage.seconds, 9.2);
  const rig = readStillRigs([{ body: stage.bodies[1]!, declaration: stage.declarations![0]! }])[name]!;
  const controls = rig.rig.controls;
  assert.ok(controls && Object.hasOwn(controls, joint), `no public ${joint} control on ${name}`);
  const control = controls[joint]!;
  assert.ok(rig.coordinates.some(({ of, axis }) => of === control.target && (control.axisId === undefined || axis === control.axisId)));
  const play = playActs(stage);
  const body = play.motion.bodies.findIndex((one) => one.id === name);
  const one = play.motion.bodies[body]!;
  const axis = one.rig.coordinates.findIndex(({ of, axis }) => of === control.target && (control.axisId === undefined || axis === control.axisId));
  assert.ok(axis >= 0, joint);
  return {
    times: play.motion.curves[one.coordinates[axis]!]!.times,
    point: (second: number, site: string, x: number, y: number, z: number) => {
      const position = play.frame(name, site, second).position;
      assertNear(position.x, x, `${name} ${site} x at ${second}`);
      assertNear(position.y, y, `${name} ${site} y at ${second}`);
      assertNear(position.z, z, `${name} ${site} z at ${second}`);
    },
    value: (second: number) => play.value(name, joint, second),
    rate: (second: number) => {
      const sample = play.reader.read({ second, side: "right", rates: true }).bodies[body];
      assert.ok(sample?.type === "present" && sample.rates);
      return sample.rates[axis]!;
    },
  };
}

test("the roundabout decelerates through one and a half revolutions in one piece", (): void => {
  const disc = playground("roundabout", "disc");
  for (let i = 0; i <= 24; ++i) {
    const t = 9 * i / 24;
    assertNear(disc.value(t), 540 * (i / 24) * (2 - i / 24), "angle", 0.01);
    assertNear(disc.rate(t), 120 * (1 - i / 24), "speed", 0.001);
    disc.point(t, "platform", 0, 0.2, 0);
    for (let post = 0; post < 4; ++post) {
      const angle = (disc.value(t) + post * 90) * Math.PI / 180;
      const x = 1.4 * Math.sin(angle);
      const z = 1.4 * Math.cos(angle);
      disc.point(t, `bar${post}`, x, 0.9, z);
      disc.point(t, `foot${post}`, x, 0.2, z);
    }
  }
  assert.deepEqual([...disc.times].filter((t) => t <= 9), [0, 9]);
  assertNear(disc.value(9.2), 540, "stopped angle", 0.01);
  assertNear(disc.rate(9.2), 0, "stopped speed", 0.001);
});

test("the hammock comes to rest after its last return", () => {
  const hanger = playground("hammock", "hanger", "hammock-swings");
  assertNear(hanger.value(0), 25, "initial displacement", 0.01);
  assertNear(hanger.value(2), 17.5, "first return", 0.01);
  assert.ok(hanger.value(7) < 0, "last backswing");
  for (const second of [8, 8.2]) {
    assertNear(hanger.value(second), 0, "settled angle", 0.01);
    assertNear(hanger.rate(second), 0, "settled speed", 0.001);
  }
});

test.each([
  ["swing", "swing", 40, 2.9, 4, 0.9],
  ["seesaw", "beam", 14, 2.4, 3, 1],
] as const)("the %s stops only at the ends of each half swing", (name, joint, degrees, period, count, keep): void => {
  const motion = playground(name, joint);
  const checkRiders = (second: number): void => {
    const angle = motion.value(second) * Math.PI / 180;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    if (name === "swing") {
      // The seated contact is at the front edge, 85 mm ahead of the chains.
      motion.point(second, "seat", 0, 2.4 - 2 * c - 0.085 * s, -2 * s + 0.085 * c);
      motion.point(second, "leftChain", 0.225, 2.4 - 1.4 * c, -1.4 * s);
      motion.point(second, "rightChain", -0.225, 2.4 - 1.4 * c, -1.4 * s);
    } else {
      for (const [end, side] of [["front", 1], ["rear", -1]] as const) {
        const seat = side * 1.2;
        const handle = side * 1.05;
        motion.point(second, `${end}Seat`, 0, 0.55 + 0.08 * c - seat * s, 0.08 * s + seat * c);
        const y = 0.55 + 0.53 * c - handle * s;
        const z = 0.53 * s + handle * c;
        motion.point(second, `${end}LeftGrip`, -side * 0.12, y, z);
        motion.point(second, `${end}RightGrip`, side * 0.12, y, z);
      }
    }
  };
  for (let i = 0; i <= 2 * count; ++i) {
    const sign = i % 2 === 0 ? 1 : -1;
    const t = i * period / 2;
    assertNear(motion.value(t), sign * degrees * AutoMovieGeometryMath.pow(keep, i / 2), "turn", 0.01);
    assertNear(motion.rate(t), 0, "turning speed", 0.001);
    checkRiders(t);
    if (i < 2 * count)
      for (const fraction of [1, 2, 3]) {
        const at = t + period * fraction / 8;
        assert.ok(sign * motion.rate(at) < 0, `${joint} stopped at ${at}`);
        checkRiders(at);
      }
  }
});
