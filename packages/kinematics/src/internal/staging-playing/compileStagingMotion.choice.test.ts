import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { compileStagingMotion } from "./compileStagingMotion";

const DIAL = { of: "dial", axis: "turn" };
const ARM = { of: "arm", axis: "turn" };

/**
 * A dial that jumps from 0 to 8 degrees at the second of a choice, and an arm that the choice moves.
 *
 * @param shared Whether both are hinges of one body, so that the choice begins the dial anew too.
 */
function play(shared: boolean, chosen: boolean) {
  const arm: string = shared ? "both" : "other";
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "chosen", end: atMoment("t3"), clearance: null,
    tolerance: { ...TRIAL_SETTING.tolerance, angle: 0.1 },
    bodies: shared
      ? [placeBody("both", createRowRig("both", ["dial", "arm"]), {}, true)]
      : [
          placeBody("both", createRowRig("both", ["dial"]), {}, true),
          placeBody("other", createRowRig("other", ["arm"]), {}, true),
        ],
    statements: [
      ...[0, 1, 2, 3].map((second) => momentAt("t" + second, second)),
      baseOf("jump", "both", spanOf(atMoment("t0"), atMoment("t3")), [
        { at: atMoment("t0"), values: [{ ...DIAL, value: 0, rate: 0 }] },
        { at: atMoment("t1"), values: [{ ...DIAL, value: 8, rate: 0, incoming: { value: 0, rate: 0 } }] },
        { at: atMoment("t3"), values: [{ ...DIAL, value: 8, rate: 0 }] },
      ]),
      {
        type: "choice", id: "decide", at: atMoment("t1"),
        groups: [
          {
            id: "raise",
            when: {
              type: "within",
              measure: { type: "coordinate", coordinate: { body: "both", ...DIAL } },
              within: { most: chosen ? 1 : -1 },
            },
            statements: [baseOf("lift", arm, spanOf(atMoment("t1"), atMoment("t3")), [
              { at: atMoment("t1"), values: [{ ...ARM, value: 0, rate: 0 }] },
              { at: atMoment("t2"), values: [{ ...ARM, value: 20, rate: 0 }] },
              { at: atMoment("t3"), values: [{ ...ARM, value: 20, rate: 0 }] },
            ])],
          },
          { id: "stay", statements: [] },
        ],
      },
    ],
  };
  const played = compileStagingMotion({
    passes: bindPasses(), continues: null, rig: () => assert.fail("inline rig"), staging,
  });
  assert.ok(played.success);
  const { motion } = played.value;
  return (second: number, side: "left" | "right", rate: boolean = false): readonly [dial: number, arm: number] => {
    const { bodies } = AutoMovieKinematicsMotionPlaying.state({ motion, second, side }).value;
    const read = (body: number, coordinate: number): number => {
      const { sample } = bodies[body]!;
      assert.ok(sample.type === "present");
      return rate ? (sample.rates?.[coordinate] ?? 0) : sample.values[coordinate]!;
    };
    return [read(0, 0), shared ? read(0, 1) : read(1, 0)];
  };
}

test.each([
  ["a body apart, taken", false, true], ["a body apart, not taken", false, false],
  ["the same body, taken", true, true], ["the same body, not taken", true, false],
] as const)("a choice keeps an authored jump at its own second: %s", (_name, shared, chosen) => {
  const read = play(shared, chosen);
  for (const [second, side, dial, arm] of [
    [0.5, "left", 0, 0], [1, "left", 0, 0], [1, "right", 8, 0],
    [1.5, "left", 8, 10], [2, "left", 8, 20], [2, "right", 8, 20], [3, "left", 8, 20],
  ] as const) {
    const found = read(second, side);
    near(found[0], dial, 1e-9, `dial at ${second} s ${side}`);
    near(found[1], chosen ? arm : 0, 1e-9, `arm at ${second} s ${side}`);
  }
  near(read(1, "right", true)[0], 0, 1e-9, "rate behind the jump");
});
