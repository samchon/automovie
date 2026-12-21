import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { PLAYGROUND_BODIES } from "../playground/data/PLAYGROUND_BODIES";

// Public products before the trunk solver optimization, at 3e5bf87d87.
// The archive identity also tracks skin tables and encoder revisions outside calibration.
const baseline: Record<string, string> = {
  f1: "d41fe6d090c780793f8db150561421252f1c6f7d450d722b2d8f435a1eb2c25d",
  m1: "995f8748439854d364ce4ee3f18a342dc9abc7aa6b5f562bebe3667f148147bb",
  f2: "df812d818f26d7f45f37042039b856228dacca7b4f46b00540a4c1571a026284",
  m2: "e34803eaa0d847aefdea5eb6d855774b022d596a2ddc8dbc446cee66e068be59",
};

for (const [id, expected] of Object.entries(baseline))
  test(`one calibration supplies the polygon, motion and native skin for ${id}`, (): void => {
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
      assert.equal(executions, 1);
      const { identity: _identity, ...preparation } = skin.value;
      // Decimal JSON numbers round-trip binary64 except for the sign of zero.
      const payload: string = JSON.stringify(
        [skeleton.value, preparation, polygon.value, motion.value],
        (_key: string, value: unknown): unknown => Object.is(value, -0) ? { negativeZero: true } : value,
      );
      const actual: string = createHash("sha256").update(payload).digest("hex");
      assert.equal(actual, expected);
    } finally {
      compiler.close();
    }
  });
