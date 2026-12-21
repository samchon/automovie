import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { PLAYGROUND_BODIES } from "../playground/data/PLAYGROUND_BODIES";

function calibrate(id: string) {
  const { parameters, mass } = PLAYGROUND_BODIES[id]!;
  const human: IAutoMovieHumanInput = {
    type: "human", id, parameters, massKg: mass,
    location: { file: "calibration.ts", line: 1, column: 1 },
  };
  let executions: number = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    observe(event): void {
      if (event.name === "human.parameterRig" && event.type === "execute") ++executions;
    },
  });
  try {
    const skeleton = compiler.model.product(human, { type: "skeleton" });
    const skin = compiler.model.product({
      type: "skin", id: "skin", location: human.location, human,
      detail: "draw", chord: 0.001, piecesChord: 0.001,
    }, { type: "skinPreparation" });
    const polygon = compiler.model.product(human, { type: "polygonModules" });
    const motion = compiler.model.product(human, { type: "measure" });
    if (!skeleton.success) assert.fail(JSON.stringify(skeleton.errors));
    if (!skin.success) assert.fail(JSON.stringify(skin.errors));
    if (!polygon.success) assert.fail(JSON.stringify(polygon.errors));
    if (!motion.success) assert.fail(JSON.stringify(motion.errors));
    return {
      executions,
      skeleton: skeleton.value,
      skin: skin.value,
      polygon: polygon.value,
      motion: motion.value,
    };
  } finally {
    compiler.close();
  }
}

for (const id of Object.keys(PLAYGROUND_BODIES))
  test(`one calibration supplies consistent, deterministic skeleton, polygon, motion and skin products for ${id}`, (): void => {
    const first = calibrate(id);
    const second = calibrate(id);
    assert.equal(first.executions, 1, `${id} runs human.parameterRig once across all four products`);
    assert.equal(second.executions, 1, `${id} second fresh session also runs human.parameterRig once`);
    assert.ok(first.skeleton.bones.length > 0, `${id} publishes skeleton bones`);
    assert.ok(first.polygon.length > 0, `${id} publishes polygon modules`);
    assert.ok(first.motion.stature > 0, `${id} publishes positive stature`);
    assert.ok(first.motion.mass > 0, `${id} publishes positive mass`);
    assert.match(first.skin.identity, /^sha256:[0-9a-f]{64}$/, `${id} publishes skin preparation identity`);
    assert.ok(first.skin.skeleton.bones.length > 0, `${id} publishes skin preparation skeleton`);
    assert.deepEqual(first.skeleton, second.skeleton, `${id} skeleton is deterministic across sessions`);
    assert.deepEqual(first.motion, second.motion, `${id} body measures are deterministic across sessions`);
    assert.deepEqual(first.polygon, second.polygon, `${id} polygon modules are deterministic across sessions`);
    assert.deepEqual(first.skin, second.skin, `${id} skin preparation is deterministic across sessions`);
  });
