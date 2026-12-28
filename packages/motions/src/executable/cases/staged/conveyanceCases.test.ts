import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readStillRigs } from "../../../internal/test/matrix/readStillRigs";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { conveyanceCases } from "./conveyanceCases";

useStageCompiler();

function playground(name: string, joint: string) {
  const row = conveyanceCases().find((one) => one.name === "conveyance-" + name);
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
  }
  assert.deepEqual([...disc.times].filter((t) => t <= 9), [0, 9]);
  assertNear(disc.value(9.2), 540, "stopped angle", 0.01);
  assertNear(disc.rate(9.2), 0, "stopped speed", 0.001);
});

test.each([
  ["swing", "swing", 40, 2.9, 4, 0.9],
  ["seesaw", "beam", 14, 2.4, 3, 1],
] as const)("the %s stops only at the ends of each half swing", (name, joint, degrees, period, count, keep): void => {
  const motion = playground(name, joint);
  for (let i = 0; i <= 2 * count; ++i) {
    const sign = i % 2 === 0 ? 1 : -1;
    const t = i * period / 2;
    assertNear(motion.value(t), sign * degrees * AutoMovieGeometryMath.pow(keep, i / 2), "turn", 0.01);
    assertNear(motion.rate(t), 0, "turning speed", 0.001);
    if (i < 2 * count)
      for (const fraction of [1, 2, 3]) {
        const at = t + period * fraction / 8;
        assert.ok(sign * motion.rate(at) < 0, `${joint} stopped at ${at}`);
      }
  }
});
