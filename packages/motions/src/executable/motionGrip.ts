import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion,
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieMotionHumanChain } from "../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { capturePerformance } from "./cases/capturePerformance";
import { requireValue } from "./cases/requireValue";
import { f1 } from "./population/human-parameters/internal/f1";
import { m2 } from "./population/human-parameters/internal/m2";

/** Inspect the reference hands on a regulation baseball through compiler powerGrip. */
const RADIUS = 0.0368;
const CENTRE: IAutoMovieVector3 = { x: 0.22, y: RADIUS, z: 5.8 };
const APPROACH: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AXIS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
// Documented default flexion search step in IAutoMovieCurlChainUntilContact.IInput, degrees.
const STEP = 1;
// Unchanged 0.01 degree clinical limit resolution.
const RANGE_END = 0.01;
const CONTACT = ((RANGE_END * Math.PI) / 180) * 0.1;

const LOCATION = {
  file: "packages/motions/src/executable/motionGrip.ts",
  line: 36,
  column: 5,
} as const;

export function inspectReferenceGrip(widened?: number): void {
  for (const [name, parameters, massKg] of [
    ["f1", f1, 60],
    ["m2", m2, 85],
  ] as const) {
    const subject = `${name}-ball`;
    const body: IAutoMovieHumanInput = {
      type: "human",
      id: subject,
      location: LOCATION,
      parameters,
      massKg,
    };
    const label = process.env.CI ? "reference hand" : name;
    const compiler = new AutoMovieCompiler();
    try {
      const { source } = capturePerformance({
        name: subject,
        location: LOCATION,
        performers: [{ subject, body }],
        composition: AutoMovieMotionHumanChain.subject(subject).play({
          id: "stand",
          location: LOCATION,
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.1 }),
        }),
      });
      const reader = requireValue(
        compiler.motion.prepare(source, {
          shapes: [subject],
          frames: [{ type: "site", performer: subject, path: ["palmRight"] }],
        }),
      );
      function inspect(width: number): IAutoMovieCompilerMotion.IPowerGrip {
        const grip = requireValue(
          compiler.motion.powerGrip(reader, {
            subject,
            side: "right",
            centre: CENTRE,
            radius: RADIUS,
            approach: APPROACH,
            axis: AXIS,
            width,
            step: STEP,
          }),
        );
        for (const digit of grip.digits) {
          assert.ok(
            Math.abs(digit.measuredGap - digit.gap) < 1e-9,
            `${label} ${digit.digit} gap`,
          );
          if (digit.measuredGap > CONTACT)
            for (const joint of digit.joints)
              assert.ok(
                joint.flexion >= joint.maximum - RANGE_END,
                `${label} ${joint.bone} stopped short`,
              );
          else
            assert.ok(digit.measuredGap >= 0, `${label} ${digit.digit} entered the ball`);
        }
        return grip;
      }
      const near = inspect(2 * RADIUS);
      if (widened === undefined) {
        if (!process.env.CI)
          console.log({
            name,
            narrow: Object.fromEntries(near.digits.map((d) => [d.digit, d.measuredGap])),
          });
        continue;
      }
      const far = inspect(2 * RADIUS + widened);
      const back: IAutoMovieVector3 = {
        x: far.wrist.position.x - near.wrist.position.x,
        y: far.wrist.position.y - near.wrist.position.y,
        z: far.wrist.position.z - near.wrist.position.z,
      };
      const travel = Math.hypot(back.x, back.y, back.z);
      assert.ok(back.y > 0 && Math.abs(travel - back.y) < 1e-9);
      const grown = far.standOff - near.standOff;
      assert.ok(grown > 0 && Math.abs(travel - grown) < 1e-9);
      for (let i = 0; i < near.digits.length; ++i) {
        const before = near.digits[i]!;
        const after = far.digits[i]!;
        if (before.measuredGap <= CONTACT)
          assert.ok(
            after.measuredGap >= 0 && after.measuredGap <= CONTACT,
            `${label} ${before.digit} lost contact`,
          );
        else {
          assert.deepEqual(after.joints, before.joints);
          assert.ok(Math.abs(after.measuredGap - before.measuredGap) <= grown + 1e-9);
        }
      }
      if (!process.env.CI)
        console.log({
          name,
          narrow: Object.fromEntries(near.digits.map((d) => [d.digit, d.measuredGap])),
          widened: Object.fromEntries(far.digits.map((d) => [d.digit, d.measuredGap])),
        });
    } finally {
      compiler.close();
    }
  }
  if (widened === undefined)
    assert.fail(
      "Missing evidenced widened grip opening delta; supply an evidenced opening width increment to run the widened comparison.",
    );
}

const widenedArg = process.argv[2] === undefined ? undefined : Number(process.argv[2]);
inspectReferenceGrip(widenedArg);
